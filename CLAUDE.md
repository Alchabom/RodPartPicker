# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

RodPartPicker is a capstone project: a PCPartPicker-style web app for building fishing rods (current UI sections: the landing page, Builder, My builds and Community Rack). It is an early-stage React 19 + TypeScript + Vite 8 SPA (react-router) backed by MySQL 8. The team built its own REST API with FastAPI in `api/` (for the learning experience). The API has pytest tests; the frontend has Vitest tests.

## Commands

- `pnpm dev`: start the Vite dev server with HMR
- `pnpm build`: type-check (`tsc -b`, project references) and then run a production build
- `pnpm lint`: run oxlint (config in `.oxlintrc.json`: react, typescript and oxc plugins; `rules-of-hooks` is an error)
- `pnpm preview`: serve the production build
- `cd api && uv run fastapi dev app/main.py --port 3001`: start the FastAPI API with auto-reload (Vite proxies `/api` to port 3001; run it alongside `pnpm dev`). Run `uv sync` in `api/` first.
- `cd api && uv run python -m app.migrate`: create the database and apply unapplied `api/migrations/*.sql` files (`pnpm db:migrate` runs the same command from the repo root)
- `cd api && uv run pytest`: run the API tests. They drop, re-migrate and use a separate `TEST_DB_NAME` database, and each test's writes are rolled back.

- `pnpm test`: run the frontend tests once with Vitest (jsdom; files are `src/**/*.test.{ts,tsx}`)
- `pnpm check:contrast`: run `scripts/check-contrast.mjs`, which checks the text and background color pairs for contrast

The frontend type check is `tsc -b` inside `pnpm build`.

pnpm is the package manager (pinned by `packageManager` in `package.json`); install with `pnpm add`. `package-lock.json` is gitignored.

## Build notes

- The React Compiler runs through `@rolldown/plugin-babel` with `reactCompilerPreset()` (see `vite.config.ts`). It memoizes automatically, so don't add `useMemo`/`useCallback`/`React.memo` by hand unless profiling shows a need.
- Path aliases are defined in **two places** that must stay in sync: `resolve.alias` in `vite.config.ts` and `compilerOptions.paths` in `tsconfig.app.json`. The aliases are `@components`, `@features`, `@hooks`, `@styles` and `@utils`, each pointing to the matching `src/` subdirectory; use them, and `@/` only for `src/lib`, `src/types` and `src/routes`. There is deliberately no `@types` alias, because it would shadow npm `@types/` packages.
- `src/types/parts.ts` holds `PartKind`, `PART_KINDS` (rig order) and `PART_LABELS`, shared by every feature. Import `cn` from `"cn"`; `src/lib/utils.ts` exists only for the shadcn CLI.
- Queries that may fail quietly set `meta: { errorMessage }`; `createQueryClient()` in `src/lib/queryClient.ts` logs them once. Tests that assert those logs use `createQueryClient({ retry: false })`.
- Global CSS lives in `src/styles/` (`index.css` is imported in `main.tsx`). It does not live at the `src/` root, even though the architecture doc's tree shows it there.
- Design tokens live in `src/styles/index.css`.
- Primitives are in `src/components/ui`. Shop components are in `src/components/shop` and are imported as `@components/shop` (including the shared `ErrorRetry` and `BuyButton`). See the layer rule in `docs/architecture_guidelines.md`.

## Architecture

The project uses a feature-based architecture. `docs/architecture_guidelines.md` is the source of truth; read it before adding modules. The key rules are:

- Each domain is a vertical slice in `src/features/<featureName>/`, with optional `api/`, `components/`, `hooks/`, `styles/`, `types/` and `utils/` subfolders and a **required `index.ts` barrel**. Code outside the feature imports only from the barrel (`@features/userProfile`), never from deep paths inside it.
- Features must not import from other features. Code that two or more features share moves to the global `src/components`, `src/hooks`, `src/utils`, `src/lib` (configured third-party clients), `src/types` or `src/routes`.
- Co-location comes first. Keep code in the file that uses it, then in the feature that uses it, and promote it to global only when two or more features need it.

Auth on the frontend: `src/lib/api.ts` (`apiFetch`) throws `ApiError` and, on a 401, refreshes the session once (shared across concurrent requests) and retries. `src/hooks/auth` (`@hooks/auth`: `AuthProvider`, `useAuth`) is the shared session state, wrapped around the app in `main.tsx`. `src/features/auth` holds the screens: `LoginPage` (`/login`), `DisplayNamePage` (`/welcome`, first name only), `AccountPage` (`/account`, renames), `RequireAuth` (route guard) and the navbar's `UserMenu`.

The landing page is `features/home` (`HomePage`), the index route `/`. The published-build fetchers and types are in `src/lib/published.ts`.

Public catalog: `src/features/catalog` holds the signed-out-friendly pages `/rack` and `/rack/:id` (outside `BuilderLayout`). Its **Open in Builder** link goes to `/builder?copy=<id>`, handled by `CopyPublishedIntent` in the builder (the `save=1` pattern), so the features never import each other. Publish controls live in the builder; shared query keys are in `src/lib/publishedKeys.ts`. See `docs/builds/published-builds.md`.

Guided builder: one step per part in rig order at `/builder/<part>` (rod first: the other steps redirect to `/builder/rod` until there's a rod), parts grouped by fit, and the summary (`RigSummary`) at `/builder`, which flags parts that no longer fit. Every step uses `StepLayout`: `RigColumn` (your rig, Remove, Next, Review rig; a desktop rail and a mobile strip built on `StepLink`) and `BrandRail` down the left, and Help me choose beside the title. Choose stays on the step; Next moves on (`nextAction` in `utils/steps.ts`). The questionnaire replaces the build only when it finishes. See `docs/superpowers/specs/2026-11-23-step-layout-design.md`. Old `/builder/<part>/<brand>` links redirect to `?brand=`. See `docs/superpowers/specs/2026-11-22-guided-builder-design.md`.

Builder persistence: both providers share the `useBuildState` reducer (`hooks/useBuildState.ts`); the builder keeps a local draft (`LocalBuildProvider`, `localStorage` keys in `utils/draftStorage.ts`) and saved builds (`SavedBuildProvider`, with debounced autosave). `RequireAuth` is a layout route wrapping every signed-in page. My builds lives at `/my-builds`. TanStack Query is the data layer: the client is in `src/lib/queryClient.ts` and query keys live next to their fetchers (e.g. `buildKeys` in `features/builder/api/builds.ts`). See `docs/builds/saved-builds.md`.

Most of these directories don't exist on disk yet (git doesn't track empty folders). Create them as needed.

## Deployment

Production runs on Vercel (one project: `vercel.json` Services, `web` = the Vite build, `api` = FastAPI) at `https://rodpartpicker.app`, with Aiven MySQL over TLS (`DB_SSL_CA`) and Resend for email. Pushes to `main` deploy to production. Run new migrations against production before merging code that needs them: `cd api && uv run --env-file ../.env.production python -m app.migrate`. See `docs/deployment.md`.

## Agent skills

`.agents/skills/` holds third-party agent skills that are pinned in `skills-lock.json`: brainstorming, frontend-design, grill-with-docs, improve-codebase-architecture and vercel-react-best-practices. The `vercel-react-best-practices` rules are useful for React performance guidance. Many of them are Next.js/server-oriented and don't apply to this client-only Vite app.

## API (FastAPI, `api/`)

`api/README.md` covers setup. FastAPI + SQLAlchemy 2 (sync, PyMySQL), Python 3.14, managed with `uv`; `ruff` is the dev linter.

- `app/config.py` loads DB settings with pydantic-settings from the repo-root `.env`.
- `app/db.py` holds the engine, `Base` (DeclarativeBase) and the `get_db` session dependency.
- Every engine comes from `make_engine()` in `app/db.py`, which pins the MySQL session `time_zone` to `'+00:00'` so TIMESTAMP columns read as UTC. Never call `create_engine` directly.
- All routes live under the `/api` prefix (`app/main.py`); `/api/health` checks the DB. Domain code goes in a package per resource (e.g. `app/parts/` with `models.py`, `schemas.py`, `router.py`).
- DB credentials come from a gitignored root `.env` (template: `.env.example`). `docs/database/schema-design.md` records the schema decisions.
- The line tables are `fly_lines`/`fly_line_models` because `LINES` is reserved in MySQL.
- `app/auth/` is passwordless email-code sign-in (`models.py`, `schemas.py`, `codes.py`, `tokens.py`, `email.py`, `cookies.py`, `deps.py`, `rate_limit.py`, `router.py`). Sessions are two httpOnly cookies: a 15-minute access JWT and a 30-day rotating refresh token (one family per sign-in; a replaced token coming back revokes the family). `docs/auth/rate-limiting.md` and `docs/auth/sessions.md` explain the flows.
- `app/published/` has a public router (`/api/published`, no sign-in) and an owner router (`/api/builds/{id}/published`). A published build is a snapshot of five part ids; the owner routes reuse `get_owned_build` from `app/builds/ownership.py`. Titles and write-ups are untrusted text, so build SQL only from SQLAlchemy expressions (see `docs/builds/published-builds.md`).
- The builds API is owner-scoped: every route acts only on the signed-in user's builds (see `docs/builds/saved-builds.md`).
- Auth settings in `.env`: `JWT_SECRET` and `CODE_HMAC_SECRET` (required), `APP_ORIGIN`, `COOKIE_SECURE` (set `false` for local http), `TRUST_PROXY_HEADERS`, `EMAIL_BACKEND` (`console` prints the code in the API's terminal; `resend` emails it), `RESEND_API_KEY`, `EMAIL_FROM`.
- The setup questionnaire (`GET /api/questionnaire/recommend`) supports small creeks (`rules/creeks.py`) and large rivers (`rules/rivers.py`); `AnswersQuery` in `app/questionnaire/schemas.py` checks that each place gets its own follow-up answers. See `docs/superpowers/specs/2026-11-23-large-rivers-questionnaire-design.md`.
- Part links and images are filled in through CSV batches: `app/part_details.py` turns `api/part_details_*.csv` into numbered seed migrations (see `docs/database/seed-data-notes.md`, "Links and images").
- `public/parts/` holds the part images (`rods/`, `reels/`, `lines/`, `leaders/`, `tippets/`), served at `/parts/...`; the API stores only the relative path. Rod images belong to the rod series; every other part has its own `image_path` (migrations 021 and 026).
- Rods are grouped into series in the database: `rod_series` (migration 024) owns each series' display name, slug, purchase link and image, and every rod has a `series_id` and an optional `size_code`. Rod ids and names never change, because builds and the questionnaire (`app/questionnaire/rules/`, one module per place, which picks by name) depend on them. `app/rods/` serves `GET /api/rods/series` (optional `?brand=<slug>`), grouped, sorted and summarized for the builder's rod page. In part-details CSVs, a rod row names a series.
- Middleware in `app/main.py` rejects `POST`/`PUT`/`PATCH`/`DELETE` under `/api` unless `Origin` equals `APP_ORIGIN` (403). Test clients must send that header; the `client` fixture does.
- Auth routes use injected time (`Now` from `get_now`) so tests can drive a `clock` fixture. The test `db` session is shared with the routes, so tests call `db.rollback()` before re-reading to catch a missing `commit()`.
- The schema is owned by the SQL migrations in `api/migrations/` (applied by `app/migrate.py`); SQLAlchemy models map onto those tables rather than creating them. Never edit an applied migration; add a new numbered file.
