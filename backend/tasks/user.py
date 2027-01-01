import logging
from uuid import UUID

logger = logging.getLogger(__name__)


def setup_new_user(
    user_id: UUID | str,
    activation_link: str | None = None,
    *,
    send_welcome_email: bool = False,
) -> None:
    """
    Run all async setup for a newly created user: settings, default deck,
    and the appropriate onboarding email.

    - Email/password sign-up: pass activation_link
    - SSO first login: pass send_welcome_email=True
    """
    from ..models import User
    from ..services import user_service
    from .email import send_active_account_email
    from .email import send_welcome_email as send_welcome_email_task

    user = User.objects.get(pk=user_id)
    user_service.provision_new_user(user)

    if activation_link:
        send_active_account_email(user.name, activation_link, user.email)
    elif send_welcome_email:
        send_welcome_email_task(user.name, user.email)

    logger.info("Setup complete for user %s", user.email)


def apply_theme_to_all_users(theme_settings: dict) -> None:
    """
    Admin theme override: write ``theme_settings`` (theme_design / theme_mode /
    theme_palette / theme_surface) into every user's settings, in batches.

    Dispatched by ``UserService.request_theme_override_for_all_users`` so the
    mass write runs on the RQ worker instead of timing out the admin's
    request when the user base is large.
    """
    from ..services import user_service

    updated = user_service.apply_theme_to_all_users(theme_settings)
    logger.info("Theme override %s applied to %s users", theme_settings, updated)
