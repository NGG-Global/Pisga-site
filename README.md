# Pisga · companion web app

The companion site of **פסגה (Pisga)**, the leadership programme NGG runs for Maccabi Healthcare.
A mobile-first, Hebrew, right-to-left single-page app for programme participants, with a
content-management area for programme staff.

| Area | Choice |
|---|---|
| Frontend | React, Vite, TypeScript |
| Backend | Supabase (authentication, Postgres with row-level security, file storage) |
| Hosting | Cloudflare (static build, served as a Worker with static assets or as a Pages project; see `docs/deployment-cloudflare.md`) |

## Current status

| Part | Status |
|---|---|
| All participant screens | Built, in the design system derived from the "פסגה – המסע הניהולי" logo (light, right-to-left, phone and desktop layouts). Checked visually against the design references, in demo mode |
| Content management for staff (sessions, documents, questionnaire, reflection questions, advisor texts) | Built. No design exists for it; it follows the design system |
| Database schema, row-level security, storage rules | Written. **Verified on a local PostgreSQL** with permission tests for every role (`npm run test:db`) |
| Connection to Supabase (`src/data/supabaseApi.ts`) | Written and type-checked. The connection and the sign-in call were checked against the project. **Data access is not yet tested**: the database scripts have not been applied there and the `pisga` schema is not yet exposed |
| Account provisioning script | Written. Only the list validation (`--dry-run`) has been run |
| Advisor | Screen and contract built; the advisor itself waits for open decisions (see `docs/open-items.md`). Switched off by default |
| Project space | Empty state, by decision. Tables for teams and stages are prepared |
| Cloudflare deployment | Live as a Worker with static assets, built from `main` on every merge (`wrangler.jsonc`, `public/_headers`) |

The first run against the development Supabase project is the next step, and is expected to
surface small adjustments. `docs/open-items.md` lists every assumption made during the build
and every decision still required.

## Run it locally

```bash
npm install
npm run dev          # demo mode: sample data in the browser, no backend needed
```

In demo mode the login screen accepts any address and password, and offers a role and a
date to preview with. Demo data lives only in the browser's local storage.

To work against a Supabase project, create `.env.local` from `.env.example`.

| Command | Purpose |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` | Type check and production build into `dist/` |
| `npm test` | Unit tests of the programme logic (dates, session status, gate scores, strengths and development focus, order of the statements) |
| `npm run test:db` | Applies the migrations to a throw-away local PostgreSQL and runs the permission tests |
| `npm run provision -- <list.csv> [--dry-run]` | Creates accounts from the participant list |

## Structure

```
src/
  theme/tokens.css      Design tokens: every colour, type sizes, spacing, radii, shadows
  theme/brand.ts        Names, alternative texts, logo and graphic paths
  content/strings.ts    Every piece of interface copy (Hebrew), in one place
  data/                 Backend interface, Supabase implementation, demo implementation
  lib/                  Dates (Israel time), programme rules, journey-map geometry, autosave
  components/           Shell (header, tab bar, footer), cards, journey map, radar chart
  screens/              One file per screen; screens/admin is the staff area
public/brand/           Logo, ridge and brush files of the design system, unchanged
public/fonts/           Place for the licensed Ploni files (not in the repository; see docs/fonts.md)
public/_headers         Security and caching headers for Cloudflare
wrangler.jsonc          Cloudflare Worker that serves the built site
supabase/migrations/    Schema, row-level security, storage, reference data
supabase/tests/         Permission tests and the local test runner
supabase/teardown/      Removal script for programme end
supabase/functions/     Advisor Edge Function (placeholder)
scripts/                Account provisioning, Cloudflare build step
docs/                   Set-up, deployment, data deletion, open items
```

## Principles the code keeps to

- **Branding in one folder.** Colours are only in `src/theme/tokens.css`; names and logo
  paths only in `src/theme/brand.ts`. No other file states a colour or a logo path.
- **One design system.** The interface follows the design system derived from the programme
  logo: navy for actions and headings, cyan for decoration and progress and never for text,
  the brush gradient for rare emphasis, at most one background motif per screen.
- **Content is data.** Session details, the questionnaire (statements, title, instructions,
  closing questions), reflection questions and advisor
  texts are managed by staff in the app. Only the content supplied at hand-off is seeded.
- **Privacy by database rule, not by interface.** Journal entries, mapping answers,
  north-star sentences and advisor summaries are readable only by the participant who owns
  them. Staff roles have no database policy on those tables.
- **Shared Supabase project.** All tables are in the `pisga` schema, every policy checks
  membership of the Pisga app, and a user of another NGG app who signs in sees nothing.
- **Missing details say so, except the session facts.** Anything not yet determined is shown
  as `טרם נקבע`. The date, location and guest speakers of a session are the exception: a
  detail that has not been entered is left out, together with its icon.

## Documentation

- `docs/supabase-setup.md` — preparing the Supabase projects and accounts
- `docs/deployment-cloudflare.md` — deploying on Cloudflare
- `docs/data-deletion.md` — removing all Pisga data at programme end
- `docs/fonts.md` — supplying the licensed brand typeface
- `docs/open-items.md` — assumptions made, wording awaiting approval, open decisions
