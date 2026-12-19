# ClipTrack

[![CI](https://github.com/ZEMPYX/cliptrack/actions/workflows/ci.yml/badge.svg)](https://github.com/ZEMPYX/cliptrack/actions/workflows/ci.yml)

A dashboard for clippers. Log the clipping campaigns you're on, the clips you post for each one, and their view counts over time. ClipTrack works out what you've earned, what's still pending review, and how close each clip is to paying out.

![Dashboard](docs/dashboard.png)

## Why

Clipping campaigns pay per 1,000 verified views, but every campaign has its own terms: a different rate, a minimum view count before a clip qualifies, and a cap on what one clip can earn. Once you're posting for a few campaigns across TikTok, YouTube Shorts, Instagram Reels and X, it's hard to tell what you've actually made. I wanted one place that answers "what have I earned, what's pending, and which clips are worth pushing?"

## Features

- **Campaigns** with their payout terms: rate per 1K views, minimum views to qualify, max payout per clip, budget
- **Clip logging** from a post link. The platform is detected from the URL, and tracking parameters are stripped so the same post can't be logged twice
- **View history**: every view update is kept as a snapshot, so each clip has a growth chart and the dashboard shows total views by day
- **Earnings** split into *earned* (approved clips) and *pending* (clips still in review), with "X more views to qualify" and "hit the cap" hints
- **Filters** by platform and review status, kept in the URL so a filtered view can be bookmarked
- **CSV export** for payout tracking in a spreadsheet
- **JSON API** so a script can push view counts in automatically

![Clip detail](docs/clip.png)

## Tech

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript (strict) |
| Database | SQLite via libSQL, with Drizzle ORM and versioned migrations |
| Validation | Zod, shared by the web forms and the API |
| Styling | Tailwind CSS 4, light and dark mode |
| Tests | Vitest: unit tests plus integration tests against a real database |
| CI | GitHub Actions: lint, typecheck, test, build |

## Run it locally

Needs Node.js 20.9 or newer.

```bash
npm install
npm run setup   # creates cliptrack.db and fills it with demo data
npm run dev     # http://localhost:3000
```

`npm run setup` loads made-up demo campaigns and clips. To start empty instead, run `npm run db:migrate`.

Other scripts:

```bash
npm test            # run the test suite
npm run typecheck
npm run lint
npm run build
```

## API

All money values are integer cents.

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/campaigns` | Campaigns with clip counts, views and earnings |
| `POST` | `/api/campaigns` | Create a campaign |
| `GET` | `/api/clips?campaignId=&platform=&status=` | List clips, optionally filtered |
| `POST` | `/api/clips` | Log a clip (platform is detected from `url`) |
| `POST` | `/api/clips/:id/views` | Record a new view count |
| `GET` | `/api/clips/export` | Download clips as CSV |

```bash
curl -X POST localhost:3000/api/clips \
  -H 'content-type: application/json' \
  -d '{"campaignId":1,"title":"Clutch 1v4","url":"https://www.tiktok.com/@me/video/123","postedAt":"2026-12-18","views":4500}'

curl -X POST localhost:3000/api/clips/1/views \
  -H 'content-type: application/json' -d '{"views":25000}'
```

Errors come back as JSON with a matching status: `400` with per-field messages for bad input, `404` for a missing record, `409` for a conflict such as a post that's already logged.

## Design notes

- **Money is stored in cents.** Earnings are summed across many clips, and floating-point dollars drift (0.1 + 0.2 ≠ 0.3). Payouts round down to whole cents, the way a real payout would.
- **Snapshots, not just a number.** A clip stores its latest view count for fast lists, plus a row per update in `view_snapshots` for history. View counts are allowed to go down, because platforms remove bot views.
- **Total views by day** (`src/lib/timeline.ts`) carries each clip's latest known count forward, so a clip that wasn't re-checked on a given day still counts toward that day's total.
- **One validation layer.** The same Zod schemas check the web forms and the JSON API, so the two can't disagree. Forms keep what you typed when there's an error.
- **CSV export is safe to open in Excel.** Text cells that start with `=`, `+`, `-` or `@` are escaped, so a clip title can't run as a spreadsheet formula.
- **Data access takes the database as an argument** (`src/lib/repo.ts`), so the integration tests run the real queries against a throwaway SQLite file.

## Project layout

```
src/
  app/              pages, server actions and API routes
  components/       UI pieces, the charts and the forms
  db/               schema, connection, migrations runner, demo seed
  lib/              earnings math, URL parsing, validation, data access
drizzle/            SQL migrations
tests/              integration tests
```

## Deploying

Locally the database is a file. To host the app, create a libSQL database (for example on Turso), set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` (see `.env.example`), run `npm run db:migrate` once, and deploy to any Node host.

ClipTrack is a single-user tool and has no sign-in, so don't expose a hosted copy publicly without adding authentication first.

## What's next

- Pull view counts automatically from each platform instead of entering them
- Sign-in, so one deployment can serve many clippers
- Weekly earnings goals and alerts when a clip is close to qualifying

## Built with

I built this with Claude as an AI pair programmer.

## License

MIT
