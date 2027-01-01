"""Admin theme override: POST /api/users/apply_theme_to_all_users/ (202 + RQ task)."""

from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from backend.models import User, UserSetting
from backend.shared.application.exceptions import PermissionDeniedError
from backend.tasks.user import apply_theme_to_all_users as apply_theme_task
from backend.user.application.services import UserService
from backend.user.infrastructure.repository import UserRepository

FULL_THEME = {
    "theme_design": "sentry",
    "theme_mode": "dark",
    "theme_palette": "indigo",
    "theme_surface": "solid",
}

DISPATCH_TARGET = "backend.user.application.services.dispatch"


def settings_of(user):
    return {s.key: s.value for s in UserSetting.objects.filter(user=user)}


class ThemeOverrideApiTest(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            "admin@example.com", "pw12345!", is_superuser=True, is_validated_email=True
        )
        self.user = User.objects.create_user("user@example.com", "pw12345!", is_validated_email=True)
        self.bare = User.objects.create_user("bare@example.com", "pw12345!", is_validated_email=True)
        UserSetting.objects.create(user=self.user, key="theme_design", value="classic")
        UserSetting.objects.create(user=self.user, key="theme_mode", value="light")
        UserSetting.objects.create(user=self.user, key="daily_reminder", value=True)

    def post_as_admin(self, payload):
        self.client.force_authenticate(user=self.admin)
        return self.client.post("/api/users/apply_theme_to_all_users/", payload, format="json")

    def test_admin_queues_background_job_and_returns_202(self):
        with mock.patch(DISPATCH_TARGET) as dispatch_mock:
            res = self.post_as_admin(FULL_THEME)

        self.assertEqual(res.status_code, 202)
        self.assertEqual(res.data["status"], "queued")
        self.assertEqual(res.data["total_users"], 3)
        self.assertEqual(
            sorted(res.data["applied_keys"]),
            ["theme_design", "theme_mode", "theme_palette", "theme_surface"],
        )
        # Queued only — nothing has been applied inline in the request.
        dispatch_mock.assert_called_once()
        task_fn, queued_theme = dispatch_mock.call_args[0]
        self.assertIs(task_fn, apply_theme_task)
        self.assertEqual(queued_theme, FULL_THEME)
        self.assertEqual(settings_of(self.user)["theme_design"], "classic")

    def test_background_task_applies_theme_to_every_user(self):
        apply_theme_task(FULL_THEME)

        for user in (self.admin, self.user, self.bare):
            applied = settings_of(user)
            for key, value in FULL_THEME.items():
                self.assertEqual(applied[key], value, f"{key} for {user.email}")
        # Unrelated per-user settings are left alone.
        self.assertTrue(settings_of(self.user)["daily_reminder"])

    def test_non_admin_is_forbidden_and_nothing_is_queued(self):
        self.client.force_authenticate(user=self.user)
        with mock.patch(DISPATCH_TARGET) as dispatch_mock:
            res = self.client.post("/api/users/apply_theme_to_all_users/", FULL_THEME, format="json")

        self.assertEqual(res.status_code, 403)
        dispatch_mock.assert_not_called()

    def test_anonymous_is_unauthenticated(self):
        self.client.force_authenticate(user=None)
        res = self.client.post("/api/users/apply_theme_to_all_users/", FULL_THEME, format="json")
        self.assertEqual(res.status_code, 401)

    def test_invalid_payloads_are_rejected(self):
        for payload in ({}, {"theme_mode": ""}, {"theme_mode": "  "}, {"unknown_key": "x"}):
            with self.subTest(payload=payload):
                with mock.patch(DISPATCH_TARGET) as dispatch_mock:
                    res = self.post_as_admin(payload)
                self.assertEqual(res.status_code, 400)
                dispatch_mock.assert_not_called()

    def test_only_theme_keys_are_applied(self):
        with mock.patch(DISPATCH_TARGET) as dispatch_mock:
            res = self.post_as_admin({"theme_design": "midnight", "is_superuser": "true"})

        self.assertEqual(res.status_code, 202)
        self.assertEqual(dispatch_mock.call_args[0][1], {"theme_design": "midnight"})

    def test_service_rejects_non_admin(self):
        with mock.patch(DISPATCH_TARGET):
            with self.assertRaises(PermissionDeniedError):
                UserService().request_theme_override_for_all_users(self.user, FULL_THEME)


class ApplySettingsToAllUsersRepositoryTest(TestCase):
    def test_batches_across_all_users_and_is_idempotent(self):
        users = [User.objects.create_user(f"u{i}@example.com", "pw12345!", is_validated_email=True) for i in range(3)]
        UserSetting.objects.create(user=users[0], key="theme_design", value="classic")

        updated = UserRepository.apply_settings_to_all_users({"theme_design": "sentry"}, batch_size=1)
        self.assertEqual(updated, 3)
        # Re-running (e.g. an RQ retry) must not duplicate rows.
        UserRepository.apply_settings_to_all_users({"theme_design": "sentry"}, batch_size=1)

        for user in users:
            rows = UserSetting.objects.filter(user=user, key="theme_design")
            self.assertEqual(rows.count(), 1)
            self.assertEqual(rows.get().value, "sentry")
