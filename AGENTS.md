# SynergySpace project guide

SynergySpace is a coworking marketplace and implicit social network built as a Web Development course project.

## Architecture

- `backend/`: Django 5, Django REST Framework, SQLite, and token authentication.
- `backend/core/`: models, serializers, API views, URL routes, and social/recommendation logic.
- Keep friendship, reputation, and recommendation logic in `backend/core/social.py`.
- Prefer function-based DRF views with `@api_view`, consistent with the existing API.
- `frontend/`: React 18, Vite, React Router, and plain CSS in `src/styles.css`.
- `frontend/src/api.js` attaches the auth token to API requests. Vite proxies `/api` to Django at `127.0.0.1:8000`.

## Development commands

Backend, from `backend/`:

```bash
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed             # optional demo users and original data
python manage.py seed_demo_spaces # optional fictional city listings
python manage.py runserver
```

Frontend, from `frontend/`:

```bash
npm install
npm run dev
npm run build
```

## Conventions

- Prefer simple, readable code over clever abstractions.
- Add comments for important or non-obvious behavior, not every line.
- Reuse existing models, APIs, and components when practical; avoid unnecessary dependencies and migrations.
- Preserve authentication, authorization, API behavior, and existing routes when changing the UI.
- Explain non-trivial Django concepts briefly. When describing changes, identify the affected project layer, explain the reason and approach, and summarize the result in plain language.

## Design

- Maintain the forest green (`#153F35`), jade (`#26745B`), warm ivory (`#F5F4EF`), white, and subtle gold (`#D9B875`) palette.
- Keep layouts responsive, readable, and consistent with the existing CSS variables and typography.
- The seat map (`SeatMap.jsx`) is a signature visual element; preserve it when changing workspace views.
