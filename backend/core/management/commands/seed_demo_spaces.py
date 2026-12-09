"""Create and refresh the 19 fictional, illustrative city listings in the demo.

Run after ``python manage.py seed``. This command only creates missing demo
spaces and updates the known seeded demo spaces; it never edits users, leases,
ratings, or other user-created space records.
"""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

from core.models import Space


DEMO_MARKER = "demo: fictional listing"

LEGACY_DEMO_SPACES = [
    {
        "owner": "alice", "old_title": "West Lake Hub", "title": "West Lake Greenhouse Co-work",
        "city": "Hangzhou", "address": "Fictional demo address — Xihu District",
        "description": "Fictional demo listing, not an operating venue. A compact shared-desk concept for independent workers, with four bookable seats, a communal table and a small meeting room.",
        "price_per_day": 80, "capacity": 4, "workspace_type": "Shared coworking desks",
        "amenities": "wifi, coffee, meeting room, shared table",
    },
    {
        "owner": "alice", "old_title": "Binjiang Tech Corner", "title": "Binjiang Signal Studio",
        "city": "Hangzhou", "address": "Fictional demo address — Binjiang District",
        "description": "Fictional demo listing, not an operating venue. A small focus-first workspace concept with three desks, standing options and a quiet corner for uninterrupted work.",
        "price_per_day": 60, "capacity": 3, "workspace_type": "Quiet workspaces",
        "amenities": "wifi, standing desks, quiet zone",
    },
    {
        "owner": "bob", "old_title": "Jing'an Loft", "title": "Jing'an Foundry Offices",
        "city": "Shanghai", "address": "Fictional demo address — Jing'an District",
        "description": "Fictional demo listing, not an operating venue. A five-seat private-office concept with an industrial finish, meeting table and phone booth for confidential calls.",
        "price_per_day": 120, "capacity": 5, "workspace_type": "Private offices",
        "amenities": "wifi, coffee, printer, phone booth, private office",
    },
    {
        "owner": "bob", "old_title": "Pudong River View", "title": "Pudong Skyline Work Club",
        "city": "Shanghai", "address": "Fictional demo address — Pudong District",
        "description": "Fictional demo listing, not an operating venue. A two-seat premium work-club concept for focused client days, with lounge seating and reserved parking listed as illustrative amenities.",
        "price_per_day": 150, "capacity": 2, "workspace_type": "Premium business lounges",
        "amenities": "wifi, lounge, parking, coffee",
    },
]

# title, city, address, description, price/day, seats, workspace type, amenities
DEMO_SPACES = [
    ("Canal Light Commons", "Hangzhou", "Fictional demo address — Gongshu District",
     "Fictional demo listing, not an operating venue. An open shared-desk concept with long communal tables, bright work zones and room to spread out; suited to freelancers who enjoy a social workday.",
     68, 12, "Shared coworking desks", "wifi, coffee, daylight"),
    ("Tea Field Quiet Rooms", "Hangzhou", "Fictional demo address — Xihu District",
     "Fictional demo listing, not an operating venue. A low-noise focus concept with individual desks, soft task lighting and two phone booths for calls between deep-work sessions.",
     92, 8, "Quiet workspaces", "wifi, quiet zone, phone booth"),
    ("Qiantang Foundry", "Hangzhou", "Fictional demo address — Binjiang District",
     "Fictional demo listing, not an operating venue. A startup-hub concept built around team benches, writable walls and a flexible project area for early-stage teams working through ideas together.",
     115, 24, "Startup hubs", "wifi, meeting room, workshop"),
    ("Moss Courtyard Suites", "Hangzhou", "Fictional demo address — Shangcheng District",
     "Fictional demo listing, not an operating venue. A six-seat private-suite concept with lockable work rooms, a shared breakout table and plant-filled common space for small teams.",
     360, 6, "Private offices", "wifi, private office, meeting room"),
    ("Westward Gold Lounge", "Hangzhou", "Fictional demo address — Xiaoshan District",
     "Fictional demo listing, not an operating venue. A premium lounge concept for client-facing workdays, combining comfortable touchdown seating with quiet corners and a reservable meeting room.",
     228, 18, "Premium business lounges", "wifi, lounge, meeting room, coffee"),
    ("Jade Bridge Workroom", "Shanghai", "Fictional demo address — Jing'an District",
     "Fictional demo listing, not an operating venue. A social shared-workroom concept with open tables, printer access and coffee nearby, suited to solo workers and small project groups.",
     128, 16, "Shared coworking desks", "wifi, coffee, printer"),
    ("Stillhouse Focus Studio", "Shanghai", "Fictional demo address — Xuhui District",
     "Fictional demo listing, not an operating venue. A quiet-work concept with separated focus stations, low-distraction finishes and call booths for people who need a calm working rhythm.",
     158, 10, "Quiet workspaces", "wifi, quiet zone, phone booth"),
    ("Pudong Launchpad", "Shanghai", "Fictional demo address — Pudong District",
     "Fictional demo listing, not an operating venue. A larger startup-hub concept with team tables, whiteboards and an open event area for founders planning sprints, demos and meetups.",
     188, 32, "Startup hubs", "wifi, meeting room, event space"),
    ("Paper Lantern Offices", "Shanghai", "Fictional demo address — Huangpu District",
     "Fictional demo listing, not an operating venue. A private-office concept for small teams who need a dedicated suite, reception-style arrival area and room to keep project work in place.",
     520, 8, "Private offices", "wifi, private office, reception"),
    ("Bundline Business Salon", "Shanghai", "Fictional demo address — Hongkou District",
     "Fictional demo listing, not an operating venue. A polished business-lounge concept balancing shared work tables, relaxed seating and reservable rooms for formal conversations.",
     298, 22, "Premium business lounges", "wifi, lounge, meeting room, coffee"),
    ("North Courtyard Desks", "Beijing", "Fictional demo address — Chaoyang District",
     "Fictional demo listing, not an operating venue. A shared-desk concept with generous communal tables, personal lockers and a mix of social and window-side work zones.",
     108, 20, "Shared coworking desks", "wifi, coffee, lockers"),
    ("Quiet Pine Study", "Beijing", "Fictional demo address — Haidian District",
     "Fictional demo listing, not an operating venue. A study-like quiet workspace with individual desks, a no-call focus area and a separate phone booth for online meetings.",
     88, 9, "Quiet workspaces", "wifi, quiet zone, phone booth"),
    ("Orbit Startup Commons", "Beijing", "Fictional demo address — Shijingshan District",
     "Fictional demo listing, not an operating venue. A collaborative startup hub concept with team benches, mobile whiteboards and shared project tables for larger working groups.",
     138, 28, "Startup hubs", "wifi, meeting room, whiteboards"),
    ("Hutong House Offices", "Beijing", "Fictional demo address — Dongcheng District",
     "Fictional demo listing, not an operating venue. A compact private-office concept with dedicated team suites, a shared breakout area and meeting-room access for small groups.",
     430, 7, "Private offices", "wifi, private office, meeting room"),
    ("Capital View Club", "Beijing", "Fictional demo address — Fengtai District",
     "Fictional demo listing, not an operating venue. A premium business-club concept with quiet desk nooks, lounge seating and meeting-room options for client work or focused planning.",
     258, 20, "Premium business lounges", "wifi, lounge, meeting room, coffee"),
]


class Command(BaseCommand):
    help = "Create or refresh the 19 fictional Hangzhou, Shanghai, and Beijing demo spaces"

    def handle(self, *args, **options):
        owners = {username: User.objects.filter(username=username).first() for username in ("alice", "bob")}
        if owners["alice"] is None or owners["bob"] is None:
            raise CommandError("The original demo owners are missing. Run `python manage.py seed` first.")
        demo_owner = owners["alice"]

        # Refresh only the four exact fixtures from the original seed command.
        for item in LEGACY_DEMO_SPACES:
            owner = owners[item["owner"]]
            space = Space.objects.filter(owner=owner, title__in=[item["old_title"], item["title"]]).first()
            if space is None:
                continue
            space.title = item["title"]
            space.city = item["city"]
            space.address = item["address"]
            space.description = item["description"]
            space.price_per_day = item["price_per_day"]
            space.capacity = item["capacity"]
            space.amenities = f"{DEMO_MARKER}, type: {item['workspace_type']}, {item['amenities']}"
            space.save()

        created = 0
        existing = 0
        for title, city, address, description, price, capacity, workspace_type, amenities in DEMO_SPACES:
            defaults = {
                "owner": demo_owner,
                "city": city,
                "address": address,
                "description": description,
                "price_per_day": price,
                "capacity": capacity,
                "amenities": f"{DEMO_MARKER}, type: {workspace_type}, {amenities}",
            }
            space, was_created = Space.objects.get_or_create(title=title, defaults=defaults)
            if not was_created:
                if space.owner_id != demo_owner.id or DEMO_MARKER not in space.amenities.lower():
                    raise CommandError(f"Refusing to overwrite non-demo listing {title!r}.")
                for field, value in defaults.items():
                    setattr(space, field, value)
                space.save()
            created += int(was_created)
            existing += int(not was_created)

        self.stdout.write(self.style.SUCCESS(
            f"Fictional demo spaces: {created} created, {existing} already present."
        ))
