from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from . import social
from .models import Lease, SpaceRating, UserRating
from .serializers import (
    LeaseSerializer,
    ProfileSerializer,
    RegisterSerializer,
    SpaceBriefSerializer,
    SpaceRatingSerializer,
    SpaceSerializer,
    UserBriefSerializer,
    UserRatingSerializer,
    UserSerializer,
)


# ---------- Authentication ----------

@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return Response({"token": None, "user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    identifier = request.data.get("username") or request.data.get("email")
    password = request.data.get("password")
    user = authenticate(
        username=identifier,
        password=password,
    )
    if user is None and identifier:
        matching_email = User.objects.filter(email__iexact=identifier)
        if matching_email.count() == 1:
            user = authenticate(username=matching_email.first().username, password=password)
    if user is None:
        return Response({"detail": "Wrong username or password."}, status=status.HTTP_400_BAD_REQUEST)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": UserSerializer(user).data})


@api_view(["POST"])
def logout(request):
    # deleting the token means it can't be used again
    request.auth.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ---------- Profiles ----------

@api_view(["GET", "PUT"])
def me(request):
    user = request.user
    if request.method == "PUT":
        profile_serializer = ProfileSerializer(user.profile, data=request.data, partial=True)
        profile_serializer.is_valid(raise_exception=True)
        for field in ["first_name", "last_name", "email"]:
            if field in request.data:
                setattr(user, field, request.data[field])
        user.save()
        profile_serializer.save()

    data = UserSerializer(user).data
    data["reputation"] = social.user_reputation(user)
    return Response(data)


@api_view(["GET"])
def user_detail(request, pk):
    user = get_object_or_404(User, pk=pk)
    data = UserSerializer(user).data
    data.pop("email")  # don't show other people's emails
    data["reputation"] = social.user_reputation(user)
    data["ratings"] = UserRatingSerializer(user.ratings_received.select_related("rater"), many=True).data
    data["spaces"] = SpaceSerializer(social.spaces_with_ratings().filter(owner=user), many=True).data
    data["is_friend"] = social.are_friends(request.user, user)
    data["can_rate"] = social.can_rate_user(request.user, user)
    return Response(data)


@api_view(["POST"])
def rate_user(request, pk):
    rated = get_object_or_404(User, pk=pk)
    if not social.can_rate_user(request.user, rated):
        return Response(
            {"detail": "You can only rate people you shared a space with, or tenants of your spaces."},
            status=status.HTTP_403_FORBIDDEN,
        )
    serializer = UserRatingSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    # rating again just updates the old rating
    rating, _ = UserRating.objects.update_or_create(
        rater=request.user, rated=rated, defaults=serializer.validated_data
    )
    return Response(UserRatingSerializer(rating).data)


# ---------- Spaces ----------

@api_view(["GET", "POST"])
def space_list(request):
    if request.method == "POST":
        serializer = SpaceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        space = serializer.save(owner=request.user)
        # reload so avg_rating / rating_count are included in the response
        space = social.spaces_with_ratings().get(pk=space.pk)
        return Response(SpaceSerializer(space).data, status=status.HTTP_201_CREATED)

    spaces = social.spaces_with_ratings()

    q = request.query_params.get("q")
    if q:
        spaces = spaces.filter(Q(title__icontains=q) | Q(description__icontains=q))
    city = request.query_params.get("city")
    if city:
        spaces = spaces.filter(city__iexact=city)
    workspace_type = request.query_params.get("workspace_type")
    if workspace_type:
        spaces = spaces.filter(amenities__icontains=f"type: {workspace_type}")
    if request.query_params.get("demo") == "1":
        spaces = spaces.filter(amenities__icontains="demo: fictional listing")
    if request.query_params.get("mine") == "1":
        spaces = spaces.filter(owner=request.user)

    sort = request.query_params.get("sort", "newest")
    sort_options = {
        "newest": ["-created_at"],
        "price_low": ["price_per_day"],
        "price_high": ["-price_per_day"],
        "rating": [F("avg_rating").desc(nulls_last=True), "-rating_count"],
    }
    spaces = spaces.order_by(*sort_options.get(sort, ["-created_at"]))

    return Response(SpaceSerializer(spaces, many=True).data)


@api_view(["GET", "PUT", "DELETE"])
def space_detail(request, pk):
    space = get_object_or_404(social.spaces_with_ratings(), pk=pk)
    is_owner = space.owner == request.user

    if request.method in ["PUT", "DELETE"] and not is_owner:
        return Response({"detail": "Only the owner can change this space."}, status=status.HTTP_403_FORBIDDEN)

    if request.method == "DELETE":
        space.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    if request.method == "PUT":
        serializer = SpaceSerializer(space, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        space = social.spaces_with_ratings().get(pk=pk)

    today = timezone.localdate()
    current_leases = space.leases.filter(
        status=Lease.APPROVED, start_date__lte=today, end_date__gte=today
    ).select_related("tenant")

    data = SpaceSerializer(space).data
    data["ratings"] = SpaceRatingSerializer(space.ratings.select_related("tenant"), many=True).data
    data["current_tenants"] = UserBriefSerializer([l.tenant for l in current_leases], many=True).data
    data["is_owner"] = is_owner
    data["can_rate"] = social.can_rate_space(request.user, space)
    return Response(data)


@api_view(["POST"])
def request_lease(request, pk):
    space = get_object_or_404(social.spaces_with_ratings(), pk=pk)
    if space.owner == request.user:
        return Response({"detail": "You can't lease your own space."}, status=status.HTTP_400_BAD_REQUEST)

    serializer = LeaseSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    start_date = serializer.validated_data["start_date"]
    end_date = serializer.validated_data["end_date"]
    overlapping = Lease.objects.filter(
        space=space,
        status=Lease.APPROVED,
        start_date__lte=end_date,
        end_date__gte=start_date,
    ).count()
    if overlapping >= space.capacity:
        return Response({"detail": "The space has no seats available for those dates."}, status=status.HTTP_400_BAD_REQUEST)
    if Lease.objects.filter(tenant=request.user, space=space, status__in=[Lease.PENDING, Lease.APPROVED],
                            start_date__lte=end_date, end_date__gte=start_date).exists():
        return Response({"detail": "You already have an overlapping request for this space."}, status=status.HTTP_400_BAD_REQUEST)
    lease = serializer.save(space=space, tenant=request.user)
    return Response(LeaseSerializer(lease).data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def rate_space(request, pk):
    space = get_object_or_404(social.spaces_with_ratings(), pk=pk)
    if not social.can_rate_space(request.user, space):
        return Response(
            {"detail": "You can only rate a space after your approved lease has started."},
            status=status.HTTP_403_FORBIDDEN,
        )
    serializer = SpaceRatingSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    rating, _ = SpaceRating.objects.update_or_create(
        space=space, tenant=request.user, defaults=serializer.validated_data
    )
    return Response(SpaceRatingSerializer(rating).data)


# ---------- Leases ----------

@api_view(["GET"])
def my_leases(request):
    as_tenant = Lease.objects.filter(tenant=request.user).select_related("space", "tenant")
    as_owner = Lease.objects.filter(space__owner=request.user).select_related("space", "tenant")
    return Response({
        "as_tenant": LeaseSerializer(as_tenant, many=True).data,
        "as_owner": LeaseSerializer(as_owner, many=True).data,
    })


@api_view(["PATCH"])
def update_lease(request, pk):
    """Owner approves/rejects a pending request. Tenant can cancel their own lease."""
    lease = get_object_or_404(Lease.objects.select_related("space"), pk=pk)
    new_status = request.data.get("status")
    is_owner = lease.space.owner == request.user
    is_tenant = lease.tenant == request.user

    if is_owner and lease.status == Lease.PENDING and new_status in [Lease.APPROVED, Lease.REJECTED]:
        if new_status == Lease.APPROVED:
            # make sure the space isn't already full for these dates
            overlapping = Lease.objects.filter(
                space=lease.space,
                status=Lease.APPROVED,
                start_date__lte=lease.end_date,
                end_date__gte=lease.start_date,
            ).count()
            if overlapping >= lease.space.capacity:
                return Response(
                    {"detail": "The space is full for these dates."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
    elif is_tenant and lease.status in [Lease.PENDING, Lease.APPROVED] and new_status == Lease.CANCELLED:
        pass
    else:
        return Response({"detail": "You can't make that change."}, status=status.HTTP_403_FORBIDDEN)

    lease.status = new_status
    lease.save()
    return Response(LeaseSerializer(lease).data)


# ---------- Social network & recommendations ----------

@api_view(["GET"])
def friends(request):
    result = []
    for f in social.get_friends(request.user):
        result.append({
            "user": UserSerializer(f["user"]).data,
            "space": SpaceBriefSerializer(f["space"]).data,
            "current": f["current"],
            "start_date": f["start_date"],
            "end_date": f["end_date"],
            "reputation": social.user_reputation(f["user"]),
        })
    # people sharing a space right now go first
    result.sort(key=lambda f: not f["current"])
    for f in result:
        f["user"].pop("email")
    return Response(result)


@api_view(["GET"])
def recommendations(request):
    people = []
    for p in social.recommend_people(request.user):
        people.append({
            "user": UserBriefSerializer(p["user"]).data,
            "shared_skills": p["shared_skills"],
            "shared_interests": p["shared_interests"],
            "reasons": p["reasons"],
            "reputation": p["reputation"],
        })
    return Response({
        "spaces": SpaceSerializer(social.recommend_spaces(request.user), many=True).data,
        "people": people,
    })
