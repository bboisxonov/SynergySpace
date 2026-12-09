# SynergySpace

A web app for renting coworking space and meeting the people you work next to.
Final project for the Web Development course at Zhejiang University of Technology (ZJUT).

- **Backend:** Django + Django REST Framework, SQLite
- **Frontend:** React (Vite) + React Router, plain CSS

## Features

| Requirement | How it works |
|---|---|
| User authentication | Register and log in with username + password. Django hashes passwords; the API uses token authentication. |
| User profiles | City, skills, interests and bio. Public profile pages show reputation and reviews. |
| User interactions | **Owners** list spaces, approve or reject booking requests and rate their tenants. **Tenants** search spaces, request bookings, cancel them and rate spaces. |
| Implicit social network | Two tenants with approved bookings for the same space on overlapping dates become friends automatically. The seat map shows who is in a space today. |
| Reputation system | 1–5 star ratings for spaces and for people. Averages are used to recommend spaces (best rated, your city first) and collaborators (rating + shared skills). |

### Rules worth knowing

- A space can only be rated by a tenant whose approved booking has started.
- A person can be rated by their friends, or by the owner of a space they booked.
- An owner can't approve a booking if the space is already full for those dates (capacity check).
- Rating the same thing twice updates your old rating.

## Running it locally

You need **Python 3.10+** and **Node 18+**. Use two terminals.

### 1. Backend (terminal 1)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python manage.py seed             # optional demo data
python manage.py seed_demo_spaces # optional refresh of 19 fictional demo listings
python manage.py createsuperuser  # optional, for /admin
python manage.py runserver
```

The API runs at http://127.0.0.1:8000/api/ and the Django admin at http://127.0.0.1:8000/admin/.

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards every `/api` request to Django, so no CORS setup is needed.

### Demo accounts

After `python manage.py seed`, every demo user has the password `password123`:

- `alice` owns two spaces in Hangzhou and has a booking request waiting for approval
- `carol`, `dave` and `erin` are all at West Lake Hub right now, so they are friends
- `frank` met `carol` at a Shanghai loft last month

`seed_demo_spaces` can be rerun safely. It refreshes the four original seeded listings and creates or refreshes 15 additional clearly marked fictional listings (5 each in Hangzhou, Shanghai and Beijing), owned by the existing demo accounts. Their names, addresses and venue details are illustrative and do not identify operating locations. It does not edit users, bookings, ratings, or user-created spaces. Workspace type and demo markers are stored in the existing `amenities` field, and available seats are calculated from capacity and active bookings.

## Project structure

```
backend/
  config/            Django settings and root URLs
  core/
    models.py        Profile, Space, Lease, SpaceRating, UserRating
    social.py        friends (overlapping leases), reputation, recommendations
    serializers.py   model <-> JSON
    views.py         API endpoints
    urls.py
    management/commands/seed.py   demo users and original demo data
    management/commands/seed_demo_spaces.py  fictional multi-city listings
frontend/
  src/
    api.js           fetch helper that adds the auth token
    AuthContext.jsx  logged-in user state
    components/      SeatMap, Stars + RatingForm, SpaceRow
    pages/           one file per page
    styles.css
```

## API endpoints

| Method | URL | What it does |
|---|---|---|
| POST | `/api/auth/register/` | create account, returns token |
| POST | `/api/auth/login/` | returns token |
| POST | `/api/auth/logout/` | deletes token |
| GET, PUT | `/api/auth/me/` | your user + profile |
| GET | `/api/users/<id>/` | public profile, reputation, reviews |
| POST | `/api/users/<id>/rate/` | rate a person |
| GET, POST | `/api/spaces/` | list (`?q=`, `?city=`, `?sort=`, `?mine=1`) or create |
| GET, PUT, DELETE | `/api/spaces/<id>/` | one space (only the owner can edit or delete) |
| POST | `/api/spaces/<id>/lease/` | request a booking |
| POST | `/api/spaces/<id>/rate/` | rate a space |
| GET | `/api/leases/` | your bookings and requests for your spaces |
| PATCH | `/api/leases/<id>/` | approve / reject (owner) or cancel (tenant) |
| GET | `/api/friends/` | your network |
| GET | `/api/recommendations/` | recommended spaces and people |
