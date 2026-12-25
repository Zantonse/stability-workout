# Stability Log

A mobile-first personal training log for anterior pelvic tilt and hypermobility-safe stability work.

## What it tracks

- Phase 1: Daily APT and scapula/neck stability
- Phase 2: Structural strength, 2–3 times a week, with editable load
- PT visits and therapist homework
- Safety checks, symptom and posture check-ins, rest days
- Calendar history, streaks, a 6-week block, and per-exercise notes

## Local development

```bash
npm install
npm run dev
```

The app stores data in Postgres when `DATABASE_URL` is set. Locally it uses PGlite in `.pglite/`.

JSON export and import live in Settings.
