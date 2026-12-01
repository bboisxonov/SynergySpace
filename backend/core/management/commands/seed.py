"""Fill the database with demo data:  python manage.py seed

All demo users have the password: password123
"""
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import Lease, Space, SpaceRating, UserRating

PASSWORD = "password123"

USERS = [
    # username, first name, city, skills, bio
    ("alice", "Alice", "Hangzhou", "management, design", "I run two coworking spaces near West Lake."),
    ("bob", "Bob", "Shanghai", "finance, marketing", "Owner of a loft space in Jing'an."),
    ("carol", "Carol", "Hangzhou", "react, python, design", "Freelance frontend developer."),
    ("dave", "Dave", "Hangzhou", "python, django, data", "Backend developer, looking for a startup team."),
    ("erin", "Erin", "Hangzhou", "marketing, writing", "Content writer and social media manager."),
    ("frank", "Frank", "Shanghai", "c++, embedded, python", "Hardware engineer, travelling a lot."),
]

SPACES = [
    # owner, title, city, price, capacity, amenities, description
    ("alice", "West Lake Hub", "Hangzhou", 80, 4, "wifi, coffee, meeting room",
     "Bright open office 5 minutes from West Lake."),
    ("alice", "Binjiang Tech Corner", "Hangzhou", 60, 3, "wifi, standing desks",
     "Quiet desks close to the tech companies in Binjiang."),
    ("bob", "Jing'an Loft", "Shanghai", 120, 5, "wifi, coffee, printer, phone booth",
     "Industrial style loft in the city centre."),
    ("bob", "Pudong River View", "Shanghai", 150, 2, "wifi, river view, parking",
     "Small premium office with a view of the Huangpu river."),
]


class Command(BaseCommand):
    help = "Create demo users, spaces, leases and ratings"

    def handle(self, *args, **options):
        if User.objects.filter(username="alice").exists():
            self.stdout.write(self.style.WARNING("Demo data already exists, nothing to do."))
            return

        users = {}
        for username, first_name, city, skills, bio in USERS:
            user = User.objects.create_user(username=username, password=PASSWORD, first_name=first_name)
            user.profile.city = city
            user.profile.skills = skills
            user.profile.bio = bio
            user.profile.save()
            users[username] = user

        spaces = []
        for owner, title, city, price, capacity, amenities, description in SPACES:
            spaces.append(Space.objects.create(
                owner=users[owner], title=title, city=city, price_per_day=price,
                capacity=capacity, amenities=amenities, description=description,
            ))
        west_lake, binjiang, loft, pudong = spaces

        today = timezone.localdate()
        days = lambda n: today + timedelta(days=n)

        # carol, dave and erin are at West Lake Hub right now -> they become friends
        Lease.objects.create(space=west_lake, tenant=users["carol"], start_date=days(-10), end_date=days(20), status="approved")
        Lease.objects.create(space=west_lake, tenant=users["dave"], start_date=days(-3), end_date=days(10), status="approved")
        Lease.objects.create(space=west_lake, tenant=users["erin"], start_date=days(-5), end_date=days(5), status="approved")
        # frank and carol shared the loft last month (friends, but not "current")
        Lease.objects.create(space=loft, tenant=users["frank"], start_date=days(-40), end_date=days(-25), status="approved")
        Lease.objects.create(space=loft, tenant=users["carol"], start_date=days(-35), end_date=days(-30), status="approved")
        # a pending request so alice has something to approve
        Lease.objects.create(space=binjiang, tenant=users["frank"], start_date=days(3), end_date=days(9),
                             message="Visiting Hangzhou next week, need a quiet desk.")

        SpaceRating.objects.create(space=west_lake, tenant=users["carol"], score=5, comment="Great light and coffee.")
        SpaceRating.objects.create(space=west_lake, tenant=users["dave"], score=4, comment="Nice, a bit noisy at lunch.")
        SpaceRating.objects.create(space=loft, tenant=users["frank"], score=4, comment="Good location.")
        SpaceRating.objects.create(space=loft, tenant=users["carol"], score=3, comment="Wifi was slow.")

        UserRating.objects.create(rater=users["carol"], rated=users["dave"], score=5, comment="Helped me fix my API.")
        UserRating.objects.create(rater=users["erin"], rated=users["dave"], score=4)
        UserRating.objects.create(rater=users["dave"], rated=users["carol"], score=5, comment="Amazing designer.")
        UserRating.objects.create(rater=users["frank"], rated=users["carol"], score=4)
        UserRating.objects.create(rater=users["alice"], rated=users["erin"], score=3, comment="Left the kitchen messy.")

        self.stdout.write(self.style.SUCCESS(
            f"Demo data created. Log in as alice, bob, carol, dave, erin or frank (password: {PASSWORD})"
        ))
