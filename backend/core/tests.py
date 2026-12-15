from datetime import date, timedelta

from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import Lease, Space, UserRating
from .social import get_friends, recommend_people


class AuthenticationFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.registration_data = {
            "username": "new-member",
            "password": "safe-password-123",
            "email": "member@example.test",
            "first_name": "New",
        }

    def test_registration_creates_account_without_authenticating_or_creating_token(self):
        response = self.client.post("/api/auth/register/", self.registration_data, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.data["token"])
        self.assertNotIn("sessionid", response.cookies)
        user = User.objects.get(username="new-member")
        self.assertTrue(user.check_password(self.registration_data["password"]))
        self.assertFalse(Token.objects.filter(user=user).exists())
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_manual_login_after_registration_still_authenticates(self):
        self.client.post("/api/auth/register/", self.registration_data, format="json")

        response = self.client.post("/api/auth/login/", {
            "username": self.registration_data["username"],
            "password": self.registration_data["password"],
        }, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["token"])
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {response.data['token']}")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)

    def test_manual_login_accepts_registered_email(self):
        self.client.post("/api/auth/register/", self.registration_data, format="json")

        response = self.client.post("/api/auth/login/", {
            "email": self.registration_data["email"],
            "password": self.registration_data["password"],
        }, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["token"])

    def test_failed_registration_and_login_responses_remain_unchanged(self):
        self.client.post("/api/auth/register/", self.registration_data, format="json")

        duplicate = self.client.post("/api/auth/register/", self.registration_data, format="json")
        failed_login = self.client.post("/api/auth/login/", {
            "username": self.registration_data["username"],
            "password": "wrong-password",
        }, format="json")

        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(failed_login.status_code, 400)
        self.assertEqual(failed_login.data["detail"], "Wrong username or password.")


class SocialNetworkTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", password="password123")
        self.a = User.objects.create_user("tenant-a", password="password123", first_name="A")
        self.b = User.objects.create_user("tenant-b", password="password123", first_name="B")
        self.space = Space.objects.create(owner=self.owner, title="Green Hub", city="Hangzhou", price_per_day=10)
        self.other_space = Space.objects.create(owner=self.owner, title="Other Hub", city="Hangzhou", price_per_day=10)
        self.today = date.today()

    def lease(self, tenant, space=None, start=None, end=None, status=Lease.APPROVED):
        return Lease.objects.create(tenant=tenant, space=space or self.space,
            start_date=start or self.today, end_date=end or self.today + timedelta(days=2), status=status)

    def test_only_overlapping_approved_same_workspace_connect(self):
        self.lease(self.a)
        self.lease(self.b, start=self.today + timedelta(days=2), end=self.today + timedelta(days=4))
        self.assertEqual([x["user"] for x in get_friends(self.a)], [self.b])

    def test_different_workspace_and_nonoverlap_do_not_connect(self):
        self.lease(self.a)
        self.lease(self.b, self.other_space)
        self.assertEqual(get_friends(self.a), [])
        Lease.objects.filter(tenant=self.b).delete()
        self.lease(self.b, start=self.today + timedelta(days=3))
        self.assertEqual(get_friends(self.a), [])

    def test_cancelled_and_rejected_do_not_connect(self):
        self.lease(self.a)
        for state in (Lease.CANCELLED, Lease.REJECTED):
            self.lease(self.b, status=state)
        self.assertEqual(get_friends(self.a), [])

    def test_expired_overlap_is_one_past_connection(self):
        start = self.today - timedelta(days=8)
        end = self.today - timedelta(days=4)
        self.lease(self.a, start=start, end=end)
        self.lease(self.b, start=start + timedelta(days=1), end=end)
        self.lease(self.b, start=start, end=end)
        friends = get_friends(self.a)
        self.assertEqual(len(friends), 1)
        self.assertFalse(friends[0]["current"])
        self.assertEqual(friends[0]["start_date"], start + timedelta(days=1))

    def test_recommendations_explain_actual_profile_overlap(self):
        self.lease(self.a)
        self.lease(self.b)
        self.a.profile.skills = "design, Python"
        self.a.profile.interests = "climate tech"
        self.a.profile.save()
        self.b.profile.skills = "python"
        self.b.profile.interests = "Climate Tech"
        self.b.profile.save()
        rec = recommend_people(self.a)[0]
        self.assertEqual(rec["shared_skills"], ["python"])
        self.assertEqual(rec["shared_interests"], ["climate tech"])
        self.assertIn("Shared workspace: Green Hub", rec["reasons"])

    def test_new_profile_matches_rank_before_connections(self):
        self.lease(self.a)
        self.lease(self.b)
        self.a.profile.skills = "design, Python"
        self.a.profile.interests = "climate tech"
        self.a.profile.save()
        self.b.profile.skills = "design"
        self.b.profile.save()
        new_match = User.objects.create_user("new-match", password="password123")
        new_match.profile.skills = "python"
        new_match.profile.interests = "climate tech"
        new_match.profile.save()
        skill_match = User.objects.create_user("skill-match", password="password123")
        skill_match.profile.skills = "design"
        skill_match.profile.save()

        recommendations = recommend_people(self.a)
        self.assertEqual([item["user"] for item in recommendations], [new_match, skill_match])
        self.assertEqual(recommendations[0]["reasons"], ["Shared skills: python", "Shared interests: climate tech"])

    def test_connections_are_fallback_without_new_profile_matches(self):
        self.lease(self.a)
        self.lease(self.b)
        self.a.profile.skills = "design"
        self.a.profile.save()
        self.b.profile.skills = "python"
        self.b.profile.save()

        recommendations = recommend_people(self.a)
        self.assertEqual([item["user"] for item in recommendations], [self.b])
        self.assertEqual(recommendations[0]["reasons"], ["Shared workspace: Green Hub"])

    def test_no_shared_signals_does_not_create_new_recommendations(self):
        self.a.profile.skills = "design"
        self.a.profile.save()
        stranger = User.objects.create_user("stranger", password="password123")
        stranger.profile.interests = "gardening"
        stranger.profile.save()

        self.assertEqual(recommend_people(self.a), [])

    def test_profile_privacy_and_rating_permissions(self):
        client = APIClient()
        client.force_authenticate(self.a)
        self.assertNotIn("email", client.get(f"/api/users/{self.b.id}/").data)
        response = client.post(f"/api/users/{self.b.id}/rate/", {"score": 5})
        self.assertEqual(response.status_code, 403)
        self.lease(self.a)
        self.lease(self.b)
        response = client.post(f"/api/users/{self.b.id}/rate/", {"score": 5, "comment": "Great"})
        self.assertEqual(response.status_code, 200)
        client.post(f"/api/users/{self.b.id}/rate/", {"score": 4})
        self.assertEqual(UserRating.objects.filter(rater=self.a, rated=self.b).count(), 1)
        self.assertEqual(client.get(f"/api/users/{self.b.id}/").data["reputation"]["count"], 1)

    def test_friends_endpoint_has_booking_context(self):
        self.lease(self.a)
        self.lease(self.b)
        client = APIClient()
        client.force_authenticate(self.a)
        item = client.get("/api/friends/").data[0]
        self.assertEqual(item["space"]["title"], "Green Hub")
        self.assertEqual(item["start_date"], self.today)
