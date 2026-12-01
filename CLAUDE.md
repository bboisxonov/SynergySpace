# SynergySpace – notes for Claude Code

Final project for a Web Development course at ZJUT (Zhejiang University of Technology).
Solo student project: coworking space rental + implicit social network + reputation system.
The original assignment is the "SynergySpace" spec (CSC309 Project 1); see README.md for features.

## Stack
- backend/: Django 5 + Django REST Framework, SQLite, token auth
- frontend/: React 18 (Vite) + React Router, plain CSS (styles.css)
- Vite proxies /api to Django on 127.0.0.1:8000, so no CORS setup

## Status
All code was written without being run (the first session had no network).
First job: install, migrate, seed, start both servers, and fix any errors.

## Code style (important)
- Write code like a normal student programmer would: simple, readable, no clever tricks.
- Comments only on the important or non-obvious parts. Do NOT comment every line.
- Keep logic for friends/reputation/recommendations in backend/core/social.py.
- Prefer function-based DRF views (@api_view), matching the existing code.

## Design
- Colours: jade #1E6B57 on paper #F2F4F1, brass #B8892B only for stars.
- System fonts only (no Google Fonts; they are unreliable in China).
- The seat map component (SeatMap.jsx) is the signature visual element; keep the rest quiet.

## Owner
The student knows C++ OOP, React, HTML/CSS/SCSS/Bootstrap, and is learning Python/Django and SQL.
Explain Django concepts briefly when making non-trivial backend changes.
