"""Admin theme override: POST /api/users/apply_theme_to_all_users/ (202 + RQ task)."""

from unittest import mock

from django.test import SimpleTestCase, TestCase
from rest_framework.test import APITestCase

from backend.models import User, UserSetting
from backend.shared.application.exceptions import PermissionDeniedError, ServiceUnavailableError
from backend.tasks.user import apply_theme_to_all_users as apply_theme_task
from backend.user.application.services import UserService
from backend.user.infrastructure.repository import UserRepository
from backend.utils.dispatch import enqueue

FULL_THEME = {
    "theme_design": "sentry",
    "theme_mode": "dark",
    "theme_palette": "indigo",
    "theme_surface": "solid",
}

ENQUEUE_TARGET = "backend.user.application.services.enqueue"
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
        with mock.patch(ENQUEUE_TARGET) as enqueue_mock:
            res = self.post_as_admin(FULL_THEME)

        self.assertEqual(res.status_code, 202)
        self.assertEqual(res.data["status"], "queued")
        self.assertEqual(res.data["total_users"], 3)
        self.assertEqual(
            sorted(res.data["applied_keys"]),
            ["theme_design", "theme_mode", "theme_palette", "theme_surface"],
        )
        # Queued only — nothing has been applied inline in the request.
        enqueue_mock.assert_called_once()
        task_fn, queued_theme = enqueue_mock.call_args[0]
        self.assertIs(task_fn, apply_theme_task)
        self.assertEqual(queued_theme, FULL_THEME)
        self.assertEqual(settings_of(self.user)["theme_design"], "classic")

    def test_job_timeout_is_passed(self):
        with mock.patch(ENQUEUE_TARGET) as enqueue_mock:
            self.post_as_admin(FULL_THEME)
        self.assertEqual(enqueue_mock.call_args.kwargs.get("job_timeout"), 3600)

    def test_no_worker_still_queues_and_never_runs_inline(self):
        # dispatch() would run inline when no worker is active; enqueue() must not.
        with (
            mock.patch("backend.utils.dispatch._has_active_worker", return_value=False),
            mock.patch(ENQUEUE_TARGET) as enqueue_mock,
            mock.patch(DISPATCH_TARGET) as dispatch_mock,
        ):
            res = self.post_as_admin(FULL_THEME)
        self.assertEqual(res.status_code, 202)
        enqueue_mock.assert_called_once()
        dispatch_mock.assert_not_called()
        self.assertEqual(settings_of(self.user)["theme_design"], "classic")

    def test_enqueue_never_calls_function_inline(self):
        calls = []

        def fn(value):
            calls.append(value)

        queue = mock.Mock()
        with mock.patch("backend.utils.dispatch._has_active_worker", return_value=False):
            with mock.patch("django_rq.get_queue", return_value=queue):
                enqueue(fn, "x", job_timeout=3600)
        queue.enqueue.assert_called_once()
        self.assertIs(queue.enqueue.call_args[0][0], fn)
        self.assertEqual(queue.enqueue.call_args.kwargs.get("job_timeout"), 3600)
        self.assertEqual(calls, [])

    def test_redis_down_returns_503_and_applies_nothing(self):
        with mock.patch(ENQUEUE_TARGET, side_effect=ConnectionError("redis down")):
            res = self.post_as_admin(FULL_THEME)
        self.assertEqual(res.status_code, 503)
        self.assertEqual(settings_of(self.user)["theme_design"], "classic")

    def test_service_raises_service_unavailable_when_queue_down(self):
        with mock.patch(ENQUEUE_TARGET, side_effect=ConnectionError("redis down")):
            with self.assertRaises(ServiceUnavailableError):
                UserService().request_theme_override_for_all_users(self.admin, FULL_THEME)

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
        with mock.patch(ENQUEUE_TARGET) as enqueue_mock:
            res = self.client.post("/api/users/apply_theme_to_all_users/", FULL_THEME, format="json")

        self.assertEqual(res.status_code, 403)
        enqueue_mock.assert_not_called()

    def test_anonymous_is_unauthenticated(self):
        self.client.force_authenticate(user=None)
        res = self.client.post("/api/users/apply_theme_to_all_users/", FULL_THEME, format="json")
        self.assertEqual(res.status_code, 401)

    def test_invalid_payloads_are_rejected(self):
        for payload in ({}, {"theme_mode": ""}, {"theme_mode": "  "}, {"unknown_key": "x"}):
            with self.subTest(payload=payload):
                with mock.patch(ENQUEUE_TARGET) as enqueue_mock:
                    res = self.post_as_admin(payload)
                self.assertEqual(res.status_code, 400)
                enqueue_mock.assert_not_called()

    def test_only_theme_keys_are_applied(self):
        with mock.patch(ENQUEUE_TARGET) as enqueue_mock:
            res = self.post_as_admin({"theme_design": "midnight", "is_superuser": "true"})

        self.assertEqual(res.status_code, 202)
        self.assertEqual(enqueue_mock.call_args[0][1], {"theme_design": "midnight"})

    def test_service_rejects_non_admin(self):
        with mock.patch(ENQUEUE_TARGET):
            with self.assertRaises(PermissionDeniedError):
                UserService().request_theme_override_for_all_users(self.user, FULL_THEME)


class EnqueueTest(SimpleTestCase):
    def test_enqueue_forwards_job_timeout(self):
        queue = mock.Mock()
        with mock.patch("django_rq.get_queue", return_value=queue) as get_queue:
            enqueue(apply_theme_task, FULL_THEME, job_timeout=3600)
        get_queue.assert_called_once_with("default")
        queue.enqueue.assert_called_once()
        self.assertEqual(queue.enqueue.call_args.kwargs.get("job_timeout"), 3600)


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

    def test_conflicting_row_inserted_mid_batch_is_handled(self):
        users = [User.objects.create_user(f"r{i}@example.com", "pw12345!", is_validated_email=True) for i in range(3)]
        real_bulk_create = UserSetting.objects.bulk_create

        def racing_bulk_create(objs, **kwargs):
            # A user saving their first theme at the same moment inserts the
            # (user, key) row between the existence check and bulk_create.
            first = objs[0]
            UserSetting.objects.get_or_create(user_id=first.user_id, key=first.key, defaults={"value": "racing-value"})
            return real_bulk_create(objs, **kwargs)

        with mock.patch.object(UserSetting.objects, "bulk_create", side_effect=racing_bulk_create):
            updated = UserRepository.apply_settings_to_all_users({"theme_design": "sentry"}, batch_size=10)

        self.assertEqual(updated, 3)
        for user in users:
            rows = UserSetting.objects.filter(user=user, key="theme_design")
            self.assertEqual(rows.count(), 1)
            self.assertEqual(rows.get().value, "sentry")
