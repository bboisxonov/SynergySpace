from django.contrib import admin

from .models import Lease, Profile, Space, SpaceRating, UserRating


@admin.register(Space)
class SpaceAdmin(admin.ModelAdmin):
    list_display = ["title", "owner", "city", "price_per_day", "capacity"]
    search_fields = ["title", "city"]


@admin.register(Lease)
class LeaseAdmin(admin.ModelAdmin):
    list_display = ["space", "tenant", "start_date", "end_date", "status"]
    list_filter = ["status"]


admin.site.register(Profile)
admin.site.register(SpaceRating)
admin.site.register(UserRating)
