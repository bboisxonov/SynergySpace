"""The "implicit social network" and reputation logic.

Kept out of views.py so the rules are in one place and easy to read.
"""
from django.contrib.auth.models import User
from django.db.models import Avg, Count, F, Q
from django.utils import timezone

from .models import Lease, Space, UserRating


def get_friends(user):
    """Return everyone who shared a space with `user` at the same time.

    Two approved leases on the same space overlap when
        other.start <= mine.end  AND  other.end >= mine.start
    Returns a list of dicts: {"user", "space", "current"} where current=True
    means they are sharing the space today.
    """
    today = timezone.localdate()
    friends = {}  # user id -> info dict, so each friend appears only once

    my_leases = Lease.objects.filter(tenant=user, status=Lease.APPROVED).select_related("space")
    for lease in my_leases:
        overlapping = (
            Lease.objects.filter(
                space=lease.space,
                status=Lease.APPROVED,
                start_date__lte=lease.end_date,
                end_date__gte=lease.start_date,
            )
            .exclude(tenant=user)
            .select_related("tenant")
        )
        for other in overlapping:
            # "current" = both leases include today
            current = (
                lease.start_date <= today <= lease.end_date
                and other.start_date <= today <= other.end_date
            )
            existing = friends.get(other.tenant_id)
            # keep the "current" connection if we meet the same person twice
            if existing is None or (current and not existing["current"]):
                friends[other.tenant_id] = {
                    "user": other.tenant,
                    "space": lease.space,
                    "current": current,
                    "start_date": max(lease.start_date, other.start_date),
                    "end_date": min(lease.end_date, other.end_date),
                }

    return list(friends.values())


def are_friends(user_a, user_b):
    return any(f["user"].id == user_b.id for f in get_friends(user_a))


def can_rate_user(rater, rated):
    """Friends can rate each other, and an owner can rate people who leased their space."""
    if rater == rated:
        return False
    if are_friends(rater, rated):
        return True
    return Lease.objects.filter(space__owner=rater, tenant=rated, status=Lease.APPROVED).exists()


def can_rate_space(user, space):
    """Only tenants whose approved lease has already started can rate a space."""
    return Lease.objects.filter(
        space=space,
        tenant=user,
        status=Lease.APPROVED,
        start_date__lte=timezone.localdate(),
    ).exists()


def user_reputation(user):
    result = UserRating.objects.filter(rated=user).aggregate(average=Avg("score"), count=Count("id"))
    if result["average"] is not None:
        result["average"] = round(result["average"], 2)
    return result


def spaces_with_ratings():
    """Every Space query goes through this so avg_rating, rating_count and
    seats_taken (approved leases active today) are always there."""
    today = timezone.localdate()
    active_today = Q(
        leases__status=Lease.APPROVED,
        leases__start_date__lte=today,
        leases__end_date__gte=today,
    )
    return Space.objects.select_related("owner").annotate(
        # Joining ratings AND leases repeats every rating row the same number
        # of times, so the average stays correct, but counts need distinct=True
        avg_rating=Avg("ratings__score"),
        rating_count=Count("ratings", distinct=True),
        seats_taken=Count("leases", filter=active_today, distinct=True),
    )


def recommend_spaces(user, limit=5):
    """Best rated spaces, preferring the user's city. Skips the user's own spaces."""
    spaces = spaces_with_ratings().exclude(owner=user)
    ordering = [F("avg_rating").desc(nulls_last=True), "-rating_count"]

    city = user.profile.city
    if city:
        in_city = list(spaces.filter(city__iexact=city).order_by(*ordering)[:limit])
        if len(in_city) >= limit:
            return in_city
        # not enough in the user's city, fill the rest from other cities
        others = spaces.exclude(city__iexact=city).order_by(*ordering)[: limit - len(in_city)]
        return in_city + list(others)

    return list(spaces.order_by(*ordering)[:limit])


def recommend_people(user, limit=5):
    """Prefer new people with profile overlap; fall back to network contacts."""
    my_skills = set(user.profile.skill_list())
    my_interests = {x.strip().lower() for x in user.profile.interests.split(",") if x.strip()}
    friends = get_friends(user)
    friend_ids = {friend["user"].id for friend in friends}

    candidates = []
    for other in User.objects.exclude(id=user.id).exclude(id__in=friend_ids).select_related("profile"):
        shared = sorted(my_skills & set(other.profile.skill_list()))
        interests = sorted(my_interests & {x.strip().lower() for x in other.profile.interests.split(",") if x.strip()})
        if not shared and not interests:
            continue
        reasons = []
        if shared: reasons.append("Shared skills: " + ", ".join(shared))
        if interests: reasons.append("Shared interests: " + ", ".join(interests))
        rep = user_reputation(other)
        candidates.append({"user": other, "shared_skills": shared, "shared_interests": interests, "reasons": reasons, "reputation": rep})

    # Prefer overlap across both profile fields, then more shared terms. Rating
    # count only breaks ties between equally strong profile matches.
    candidates.sort(key=lambda r: (
        bool(r["shared_skills"] and r["shared_interests"]),
        len(r["shared_skills"]) + len(r["shared_interests"]),
        r["reputation"]["count"],
    ), reverse=True)
    if candidates:
        return candidates[:limit]

    # Keep useful recommendations available to users with no new profile
    # matches, using actual shared booking context as the explanation.
    fallback = []
    for friend in friends:
        other = friend["user"]
        shared = sorted(my_skills & set(other.profile.skill_list()))
        interests = sorted(my_interests & {x.strip().lower() for x in other.profile.interests.split(",") if x.strip()})
        reasons = [f"Shared workspace: {friend['space'].title}"]
        if shared: reasons.append("Shared skills: " + ", ".join(shared))
        if interests: reasons.append("Shared interests: " + ", ".join(interests))
        fallback.append({"user": other, "shared_skills": shared, "shared_interests": interests, "reasons": reasons, "reputation": user_reputation(other)})
    fallback.sort(key=lambda r: (
        bool(r["shared_skills"] and r["shared_interests"]),
        len(r["shared_skills"]) + len(r["shared_interests"]),
        r["reputation"]["count"],
    ), reverse=True)
    return fallback[:limit]
