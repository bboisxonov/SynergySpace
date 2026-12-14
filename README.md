# SynergySpace

SynergySpace is a coworking marketplace and implicit social network, built as a Web Development course project at Zhejiang University of Technology (ZJUT). Tenants find and request workspaces; owners list spaces and manage requests. Shared approved bookings connect tenants automatically.

## Features

- **Accounts:** Register, log in, and log out. The API uses Django token authentication; passwords are stored using Django's password hashing.
- **Profiles:** Edit your name, email, city, bio, professional skills, and project interests. Public profiles show profile details, reputation, reviews, and spaces the user lists. Other users' email addresses are not exposed.
- **Workspace marketplace:** Browse, search, filter by city and workspace type, sort by date, rating, or price, and view capacity, amenities, ratings, and reviews. Owners can create, edit, and delete their listings.
- **Bookings:** Tenants request date ranges and can cancel pending or approved bookings. Owners can approve or reject pending requests. Overlapping approved bookings are checked against space capacity, and duplicate overlapping requests from the same tenant are rejected.
- **Ratings and reputation:** Eligible tenants rate spaces after their approved booking starts. Owners can rate tenants who have an approved booking at one of their spaces; tenants can rate people in their implicit network. A repeat rating updates the existing rating. Tenant reputation is the average of ratings received.
- **Implicit network:** Tenants sharing the same workspace on overlapping approved booking dates are connected. Current shared bookings are identified separately.
- **Recommendations:** Spaces are ranked by average rating (with rating count as a tie-breaker), preferring the user's city. Collaborators are ranked by shared skills and interests, with rating count as a tie-breaker. Existing workspace connections are suggested if there are no new profile matches.

Workspace type and fictional demo markers are stored in the existing amenities field. The optional demo-space seed command creates clearly marked fictional listings and illustrative imagery; they do not represent operating venues.

## Requirements

- Python 3.10 or newer
- Node.js 18 or newer (npm included)

## Set up and run

Open two terminals from the project root.

### 1. Django API

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed              # optional: demo users, spaces, bookings and ratings
python manage.py seed_demo_spaces  # optional: refresh 19 fictional demo listings
python manage.py runserver
```

The project uses SQLite at `backend/db.sqlite3`. `migrate` creates or updates the database schema; no `makemigrations` command is needed for a normal setup. The API is at http://127.0.0.1:8000/api/ and Django admin is at http://127.0.0.1:8000/admin/.

### 2. React application

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (usually http://localhost:5173). Vite proxies `/api` requests to Django at `127.0.0.1:8000`, so start the backend first. To check a production build, run `npm run build` from `frontend/`.

## Demo accounts and walkthrough

After `python manage.py seed`, each account below uses password `password123`:

| Account | Role and useful demo data |
|---|---|
| `alice` | Owner of Hangzhou listings; has a pending request to review. |
| `bob` | Owner of Shanghai listings. |
| `carol` | Tenant with current and past shared-workspace connections. |
| `dave`, `erin` | Tenants currently sharing West Lake Hub with Carol. |
| `frank` | Tenant with a pending request to Alice and a past shared booking with Carol. |

To demonstrate tenant flows, sign in as `carol` to view the current network, ratings, recommendations, and workspace marketplace. Use an eligible approved booking to submit a space rating. To demonstrate owner request management, sign in as `alice` and open **Bookings** to approve or reject Frank's pending request. To demonstrate listing management, choose **List your space** or open one of the owner's listings to edit it. Registration creates a general account that can both rent spaces and list a workspace.

The `seed` command creates its demo records only if `alice` does not already exist. `seed_demo_spaces` is safe to rerun: it refreshes its known fictional listings without editing users, bookings, ratings, or user-created spaces.

## Project structure

```text
backend/                 Django project and SQLite database
  core/models.py          Profiles, spaces, leases, and ratings
  core/serializers.py     API validation and JSON representations
  core/views.py           Authentication and marketplace API views
  core/social.py          Connections, reputation, and recommendations
  core/management/commands/  Demo data commands
frontend/src/
  App.jsx                 Routes and navigation
  api.js                  API helper with token authentication
  AuthContext.jsx         Signed-in user state
  components/             Seat map, ratings, booking status, space cards
  pages/                  Marketplace, profiles, bookings, and people
  styles.css              Application styles and responsive layouts
```

## Main API routes

All routes except registration and login require an authentication token.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register/`, `/api/auth/login/` | Create account or sign in |
| POST | `/api/auth/logout/` | Revoke the current token |
| GET, PUT | `/api/auth/me/` | Read or update your profile |
| GET | `/api/users/<id>/` | Public profile and reputation |
| POST | `/api/users/<id>/rate/` | Rate an eligible person |
| GET, POST | `/api/spaces/` | Browse or list spaces |
| GET, PUT, DELETE | `/api/spaces/<id>/` | View or manage a space (owner manages) |
| POST | `/api/spaces/<id>/lease/` | Request a booking |
| POST | `/api/spaces/<id>/rate/` | Rate a space after an eligible booking starts |
| GET | `/api/leases/` | View your tenant bookings and owner requests |
| PATCH | `/api/leases/<id>/` | Owner approves/rejects; tenant cancels |
| GET | `/api/friends/` | View implicit network connections |
| GET | `/api/recommendations/` | Get workspace and collaborator recommendations |
