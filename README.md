# GIS Telangana · MSME Management Portal

Internal portal for the Telangana MSME database. Built with Next.js 16 (App Router), React 19,
Tailwind v4, TanStack Query. Talks to the MSME API at `https://api.msme.metaversedu.in/msme`.

## Features

- **Login** — `POST /api/auth/login`, JWT bearer stored client-side, route guard.
- **All MSMEs** — table over `POST /api/msme-unit/search` with name / mobile / district filters +
  pagination. Row → detail drawer (`GET /api/msme-unit/{id}`), inline edit (`PUT /api/msme-unit/update`).
- **Duplicates** — groups of likely-duplicate units, each opening a **side-by-side merge workspace**:
  pick a master, resolve conflicts field-by-field (click a value or type a custom one), live merged
  preview, then commit → `PUT /api/msme-unit/update` (master) + `PUT /api/msme-unit/mark-duplicate` (losers).

## Run

```bash
npm install --cache ./.npm-cache   # local cache avoids a root-owned ~/.npm
npm run dev                         # http://localhost:4100
```

Sign in with MSME portal credentials.

## Duplicate grouping = the only pending API

The backend endpoint that returns *groups* of duplicates isn't built yet. The entire app reads
groups through two functions in **`lib/api/duplicates.ts`** (`fetchDuplicateGroups`,
`fetchDuplicateGroup`), currently backed by realistic mock data. When the API lands, replace those
two function bodies — map the response into the `DuplicateGroup` shape — and nothing else changes.
Everything else (search, detail, edit, update, mark-duplicate) is already live.

## Config

`MSME_API_ORIGIN` in `.env.local` points at the upstream. `next.config.mjs` proxies
`/msme-api/*` → that origin (same-origin, so no browser CORS).
