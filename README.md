# Stability Log

A mobile-first personal training log for anterior pelvic tilt and hypermobility-safe stability work.

## What it tracks

- Today uses a compact session selector for Phase 1, Phase 2, and Daily GOATA Recode
- Phase 1: Daily APT, scapula/neck stability, and optional APT Airplane seat drills
- Phase 2: Structural strength, 2–3 times a week, with editable load and a wall-press hip isometric
- Daily GOATA Recode: 2–3 minutes of supported child rockers and a back-chain stance hold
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
