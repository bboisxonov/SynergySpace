from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver

User = settings.AUTH_USER_MODEL


class Profile(models.Model):
    """Extra info about a user. Django's User already has username, email, names."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    bio = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    # Kept as simple comma separated text, e.g. "python, design, marketing"
    skills = models.CharField(max_length=255, blank=True)
    interests = models.CharField(max_length=255, blank=True)

    def skill_list(self):
        return [s.strip().lower() for s in self.skills.split(",") if s.strip()]

    def __str__(self):
        return f"Profile of {self.user}"


# Every new user automatically gets an empty profile.
@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)


class Space(models.Model):
    """A coworking space listed by an Owner."""

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="spaces")
    title = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=100)
    address = models.CharField(max_length=255, blank=True)
    price_per_day = models.DecimalField(max_digits=8, decimal_places=2)
    capacity = models.PositiveIntegerField(default=1)
    amenities = models.CharField(max_length=255, blank=True)  # comma separated
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Lease(models.Model):
    """A Tenant's request to use a Space between two dates.

    Flow: tenant sends a request (pending) -> owner approves or rejects.
    Only approved leases count for the social network and ratings.
    """

    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"
    STATUS_CHOICES = [
        (PENDING, "Pending"),
        (APPROVED, "Approved"),
        (REJECTED, "Rejected"),
        (CANCELLED, "Cancelled"),
    ]

    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name="leases")
    tenant = models.ForeignKey(User, on_delete=models.CASCADE, related_name="leases")
    start_date = models.DateField()
    end_date = models.DateField()
    message = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.tenant} @ {self.space} ({self.start_date} - {self.end_date})"


class SpaceRating(models.Model):
    """A tenant rates a space they used (1-5 stars). One rating per tenant per space."""

    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name="ratings")
    tenant = models.ForeignKey(User, on_delete=models.CASCADE, related_name="space_ratings_given")
    score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["space", "tenant"]


class UserRating(models.Model):
    """One user rates another (1-5 stars).

    Allowed when they shared a space (friends) or when the rater owns
    a space that the rated user leased.
    """

    rater = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ratings_given")
    rated = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ratings_received")
    score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["rater", "rated"]
