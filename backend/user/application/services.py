import logging
from datetime import UTC, timedelta
from typing import Any

from django.db import transaction

from backend.shared.application.exceptions import (
    PermissionDeniedError,
    ServiceUnavailableError,
    ValidationError,
)
from backend.shared.infrastructure.cache import default_cache
from backend.tasks.user import apply_theme_to_all_users as apply_theme_to_all_users_task
from backend.tasks.user import setup_new_user as setup_new_user_task
from backend.user.infrastructure.repository import UserRepository
from backend.utils.dispatch import dispatch, enqueue

logger = logging.getLogger(__name__)

DEFAULT_DECK_NAME_TEMPLATE = "{name}'s Default deck"

# Preset decks cloned into every new user's account on provisioning.
# (source_deck_id, name_template) — template may use {name} for the display name.
STARTER_DECKS = (
    ("cc98f412-884d-4565-ac56-fef00e8492de", "{name}'s Travel English: Airports & Flights"),
    ("98cf5450-4b6d-4d64-a5d6-ccf6b1c26ab9", "Tech English: Computer Basics"),
)


class UserService:
    def __init__(self, user_repo: type[UserRepository] | UserRepository = UserRepository, cache: Any = default_cache):
        self._user_repo = user_repo
        self._cache = cache

    @transaction.atomic
    def user_get_or_create_validated_email_user(self, email: str, **extra_data):
        user = self._user_repo.get_by_email(email)
        if user:
            return user, False
        extra_data["is_validated_email"] = True
        user = self._user_repo.create_user(email, None, **extra_data)
        dispatch(setup_new_user_task, user.id, send_welcome_email=True)
        return user, True

    def seed_settings_for_user(self, user):
        self._user_repo.seed_settings(user)

    @transaction.atomic
    def create_default_deck_for_user(self, user):
        return self._user_repo.create_default_deck(user, DEFAULT_DECK_NAME_TEMPLATE)

    @transaction.atomic
    def clone_starter_decks_for_user(self, user):
        return self._user_repo.clone_starter_decks(user, STARTER_DECKS)

    def provision_new_user(self, user):
        self.seed_settings_for_user(user)
        self.create_default_deck_for_user(user)
        self.clone_starter_decks_for_user(user)

    def active_user(self, user_id):
        user = self._user_repo.get_by_id(user_id)
        if user:
            user.is_validated_email = True
            self._user_repo.save(user)
            self.clear_cache(user_id)

    def clear_cache(self, user_id, cache=None):
        self._user_repo.clear_cache(user_id, cache or self._cache)

    def get_settings(self, user):
        return {s.key: s.value for s in self._user_repo.get_settings(user)}

    def update_settings(self, user, settings_dict):
        return {s.key: s.value for s in self._user_repo.update_settings(user, settings_dict)}

    # The only setting keys an admin theme override may push to every user.
    THEME_SETTING_KEYS = ("theme_design", "theme_mode", "theme_palette", "theme_surface")

    def _normalize_theme_override(self, theme_settings):
        if not isinstance(theme_settings, dict):
            raise ValidationError("Theme settings must be an object.")
        normalized = {}
        for key in self.THEME_SETTING_KEYS:
            if key not in theme_settings:
                continue
            value = theme_settings[key]
            if not isinstance(value, str) or not value.strip() or len(value) > 64:
                raise ValidationError(f"Invalid value for {key}.")
            normalized[key] = value.strip()
        if not normalized:
            raise ValidationError("Provide at least one theme setting to apply.")
        return normalized

    def request_theme_override_for_all_users(self, admin_user, theme_settings):
        """Admin-only: queue a background job applying a theme to all users.

        Returns ``queued`` immediately (HTTP 202 at the view) so pushing the
        theme to a large user base never blocks on request timeout. Users
        keep ownership of the result afterwards — nothing locks them out of
        changing their own appearance later.
        """
        if not getattr(admin_user, "is_superuser", False):
            raise PermissionDeniedError("Only admins can apply a theme to all users.")
        normalized = self._normalize_theme_override(theme_settings)
        total_users = self._user_repo.count_users()
        try:
            enqueue(apply_theme_to_all_users_task, normalized, job_timeout=3600)
        except Exception as exc:
            logger.exception("Failed to queue theme override")
            raise ServiceUnavailableError(
                "Background queue is unavailable. Start Redis and the worker, then try again."
            ) from exc
        return {
            "status": "queued",
            "total_users": total_users,
            "applied_keys": sorted(normalized),
        }

    def apply_theme_to_all_users(self, theme_settings):
        """The background work itself: write the theme to every user's settings."""
        normalized = self._normalize_theme_override(theme_settings)
        return self._user_repo.apply_settings_to_all_users(normalized)

    def change_password(self, user, old_password, new_password):
        if not user.check_password(old_password):
            raise ValidationError("Wrong password.")
        user.set_password(new_password)
        self._user_repo.save(user)


class AuthService:
    def __init__(self, oauth):
        self._oauth = oauth

    def get_verify_email_token(self, user):
        from rest_framework_simplejwt.tokens import RefreshToken

        refresh = RefreshToken.for_user(user)
        return str(refresh)

    def get_token(self, user):
        from typing import Any, cast

        from django.contrib.auth.models import update_last_login
        from rest_framework_simplejwt.settings import api_settings
        from rest_framework_simplejwt.tokens import RefreshToken

        refresh = RefreshToken.for_user(user)
        token = {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }
        if api_settings.UPDATE_LAST_LOGIN:
            update_last_login(cast(Any, None), user)
        return token

    # Invite links embed the granted role, so they must not be valid forever —
    # a leaked link would otherwise be a permanent unauthenticated grant.
    INVITE_TOKEN_LIFETIME = timedelta(days=7)

    def blacklist_refresh_token(self, refresh_token: str) -> None:
        """Revoke a refresh token on logout so it can't be reused for its full
        30-day lifetime if leaked. No-op for already invalid/expired tokens."""
        from rest_framework_simplejwt.exceptions import TokenError
        from rest_framework_simplejwt.tokens import RefreshToken

        try:
            RefreshToken(refresh_token).blacklist()
        except TokenError:
            pass

    def get_invite_token(self, deck_id, role):
        from datetime import datetime

        from backend.token import JWTToken

        payload = {
            "deck_id": deck_id,
            "role": role,
            "exp": datetime.now(UTC) + self.INVITE_TOKEN_LIFETIME,
        }
        return JWTToken.generate_token(payload)

    def google_validate_id_token(self, id_token: str):
        return self._oauth.validate_id_token(id_token)

    def google_get_access_token(self, code: str, redirect_uri: str) -> str:
        return self._oauth.get_access_token(code, redirect_uri)

    def google_get_user_info(self, access_token: str):
        return self._oauth.get_user_info(access_token)

    def google_profile_from_user_data(self, user_data):
        return {
            "email": user_data["email"],
            "first_name": user_data.get("given_name", ""),
            "last_name": user_data.get("family_name", ""),
            "name": user_data.get("name", ""),
            "image_url": user_data.get("picture", ""),
        }
