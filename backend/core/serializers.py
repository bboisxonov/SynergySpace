from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import serializers

from .models import Lease, Profile, Space, SpaceRating, UserRating


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["bio", "city", "skills", "interests"]


class UserBriefSerializer(serializers.ModelSerializer):
    """Small version of a user, used inside other objects (space owner, lease tenant...)."""

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name"]


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "email", "profile"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["username", "password", "email", "first_name", "last_name"]

    def create(self, validated_data):
        # create_user hashes the password, never save it as plain text
        return User.objects.create_user(**validated_data)


class SpaceSerializer(serializers.ModelSerializer):
    owner = UserBriefSerializer(read_only=True)
    # these two come from .annotate() in social.spaces_with_ratings()
    avg_rating = serializers.FloatField(read_only=True)
    rating_count = serializers.IntegerField(read_only=True)
    seats_taken = serializers.IntegerField(read_only=True)

    class Meta:
        model = Space
        fields = [
            "id", "owner", "title", "description", "city", "address",
            "price_per_day", "capacity", "amenities", "created_at",
            "avg_rating", "rating_count", "seats_taken",
        ]


class SpaceBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Space
        fields = ["id", "title", "city"]


class LeaseSerializer(serializers.ModelSerializer):
    space = SpaceBriefSerializer(read_only=True)
    tenant = UserBriefSerializer(read_only=True)

    class Meta:
        model = Lease
        fields = ["id", "space", "tenant", "start_date", "end_date", "message", "status", "created_at"]
        read_only_fields = ["status"]

    def validate(self, data):
        if data["end_date"] < data["start_date"]:
            raise serializers.ValidationError("End date can't be before start date.")
        # Booking past dates would let someone rate a space they never used
        # and become "friends" with people they never met.
        if data["start_date"] < timezone.localdate():
            raise serializers.ValidationError("You can't book dates in the past.")
        return data


class SpaceRatingSerializer(serializers.ModelSerializer):
    tenant = UserBriefSerializer(read_only=True)

    class Meta:
        model = SpaceRating
        fields = ["id", "tenant", "score", "comment", "created_at"]


class UserRatingSerializer(serializers.ModelSerializer):
    rater = UserBriefSerializer(read_only=True)

    class Meta:
        model = UserRating
        fields = ["id", "rater", "score", "comment", "created_at"]
