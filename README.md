# RodPartPicker

A capstone project: a PCPartPicker-style web app for building fly fishing setups. Pick a rod, reel, line, leader and tippet, see the total price, and find out whether the parts work together. Live at <https://rodpartpicker.app>.

## Features

- **Guided builder:** one step per part, rod first, with parts grouped by whether they fit and a summary that flags parts that no longer fit. A signed-out draft is kept in the browser.
- **Sign-in and saved builds:** passwordless email-code sign-in; signed-in users save builds to their account (with autosave) and manage them on My builds.
- **Community Rack:** publish a build with a title and write-up; anyone can browse the Rack and open a published build in the builder.
- **Compatibility highlights:** parts pages highlight the parts that fit the rest of your build. A highlighted part never causes a warning.
- **Build warnings:** the build page flags mismatches in line weight, tippet size and fresh or salt water. Warnings are advice and never stop you from choosing a part.
- **Line recommendations:** lines heavier than standard for their weight are recommended for fast-action rods.
- **Setup questionnaire:** a button on the build page asks five questions (experience, where you fish, target species, whether it's your only rod, budget) and fills your build with a full setup. Each part shows why it was picked, and you can still change any of them. Small creeks and large rivers are supported; the other kinds of water are marked "coming soon".

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, React Router, Tailwind CSS, shadcn/ui |
| API | FastAPI, SQLAlchemy 2, PyMySQL, Python 3.14 |
| Database | MySQL 8, with plain SQL migrations |
| Tooling | pnpm, uv, oxlint, ruff, pytest |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 24 and [pnpm](https://pnpm.io/)
- [uv](https://docs.astral.sh/uv/), which also installs Python 3.14
- [MySQL Server](https://dev.mysql.com/downloads/mysql/) 8.0.16 or later

### Setup

1. Copy `.env.example` to `.env`. Set `DB_PASSWORD` to your MySQL password, and fill in `JWT_SECRET` and `CODE_HMAC_SECRET` with the command shown in `.env.example`. Never commit `.env`.
2. Install the dependencies:
   ```sh
   pnpm install
   cd api && uv sync && cd ..
   ```
3. Create the database and load the catalog:
   ```sh
   pnpm db:migrate
   ```

### Running

Use two terminals:

```sh
# Terminal 1: API on http://localhost:3001
cd api
uv run fastapi dev app/main.py --port 3001

# Terminal 2: app on http://localhost:5173
pnpm dev
```

Open <http://localhost:5173>. To check the connection, <http://localhost:5173/api/health> should return `{"api":"ok","db":"ok"}`. If it says `"db":"unreachable"`, MySQL isn't running or `.env` is wrong.

The interactive API docs are at <http://localhost:3001/docs>.

To sign in locally, use <http://localhost:5173/login>. The code isn't emailed by default; it's printed in the API's terminal. [Email (sign-in codes)](api/README.md#email-sign-in-codes) covers sending real email with Resend.

### After pulling

`.env` is gitignored, so pulling never updates it. Compare yours with `.env.example`, run `pnpm db:migrate`, and restart the API. The checklist is in [After pulling](api/README.md#after-pulling).

## Commands

Run these from the repo root:

| Command | What it does |
|---|---|
| `pnpm dev` | Start the frontend with hot reload |
| `pnpm build` | Type-check and build for production |
| `pnpm lint` | Lint the frontend with oxlint |
| `pnpm preview` | Serve the production build |
| `pnpm test` | Run the frontend tests (Vitest) |
| `pnpm check:contrast` | Check the color pairs for contrast |
| `pnpm db:migrate` | Apply any new database migrations |

Run these from `api/`:

| Command | What it does |
|---|---|
| `uv run pytest` | Run the API tests |
| `uv run ruff check .` | Lint the API |
| `uv run ruff format .` | Format the API |

The tests use a separate `rodpartpicker_test` database, which they drop and rebuild on each run, so your MySQL user needs permission to create databases. Your development data isn't touched.

## API

All routes start with `/api`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | API and database status |
| POST | `/auth/code` | Email a sign-in code (rate limited) |
| POST | `/auth/verify` | Check the code and start a session (sets cookies) |
| POST | `/auth/refresh` | Swap the refresh cookie for new tokens |
| POST | `/auth/logout` | End the session and clear the cookies |
| GET, PUT | `/auth/me` | The signed-in user; set the display name |
| GET | `/parts/{rod,reel,line,leader,tippet}` | List a component's parts |
| GET | `/rods/series` | Rods grouped by series (optional `?brand=<slug>`) |
| GET, POST | `/builds` | List or create saved builds |
| GET, PUT, DELETE | `/builds/{id}` | Read, replace or delete a saved build |
| GET, PUT, DELETE | `/builds/{id}/published` | Read, publish or unpublish a saved build |
| GET | `/published` | List published builds (the Community Rack) |
| GET | `/published/{id}` | One published build with its parts |
| GET | `/questionnaire/recommend` | Recommend a full setup from the questionnaire answers |
| GET | `/compatibility/parts` | Parts that fit the selected build |
| GET | `/compatibility/check` | Warnings for the selected build |

Writes (`POST`, `PUT`, `PATCH`, `DELETE`) need an `Origin` header matching `APP_ORIGIN`; the browser sends it for you.

Both compatibility routes take any of `rodId`, `reelId`, `flyLineId`, `leaderId` and `tippetId`. `/compatibility/parts` also takes `water=fresh` or `water=salt`.

## Project structure

```text
api/                  FastAPI app
  app/
    auth/             Email-code sign-in, sessions and rate limits
    builds/           Saved builds
    compatibility/    Compatibility rules and endpoints
    parts/            Parts catalog
    published/        Community Rack (published builds)
    questionnaire/    Setup questionnaire rules
    rods/             Rod series
  migrations/         Numbered SQL migrations
  tests/              pytest suite
docs/                 Architecture, database and design records
src/
  components/         Shared components, including shadcn/ui
  features/auth/      Login, display name, route guard and user menu
  features/builder/   The guided builder, saved builds and publishing
  features/catalog/   Community Rack pages
  features/home/      Landing page
  hooks/auth/         Shared session state (AuthProvider, useAuth)
  lib/                Shared utilities and the API client
  routes/             App routes
```

The frontend is organized by feature. Each feature in `src/features/` exposes its public API through an `index.ts`, and features don't import from each other.

## Documentation

- [Frontend architecture guidelines](docs/architecture_guidelines.md)
- [Database design record](docs/database/schema-design.md), including the compatibility rules
- [Seed data notes](docs/database/seed-data-notes.md)
- [API setup and migrations](api/README.md)
- [Deployment](docs/deployment.md)
- [Sign-in rate limits](docs/auth/rate-limiting.md) and [sessions and refresh](docs/auth/sessions.md)
- [Design specs](docs/superpowers/specs/) and [implementation plans](docs/superpowers/plans/)
