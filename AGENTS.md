# AGENTS.md

## Project

**Objekt Tracker** — web app for exploring digital collectibles (Objekts) from Cosmo, a K-pop blockchain app by Modhaus Inc.

## Monorepo Structure

| Path                | Name             | Purpose                                                                   |
| ------------------- | ---------------- | ------------------------------------------------------------------------- |
| `apps/web`          | `web`            | Main frontend (TanStack React Start + Vite, Base UI)                      |
| `apps/worker`       | `worker`         | Background job worker (`Bun.cron`)                                        |
| `apps/indexer`      | `indexer`        | NFT metadata indexer (Subsquid)                                           |
| `apps/migrate`      | `migrate`        | One-shot main DB migration image (`packages/db/migrations`)               |
| `packages/api`      | `@repo/api`      | ORPC routers and services                                                 |
| `packages/db`       | `@repo/db`       | Database schema (Drizzle ORM + PostgreSQL)                                |
| `packages/lib`      | `@repo/lib`      | Shared utilities                                                          |
| `packages/cosmo`    | `@repo/cosmo`    | Cosmo SDK                                                                 |
| `packages/email`    | `@repo/email`    | Auth email templates (jsx-email), rendered to HTML and plain text for SES |
| `packages/lint`     | `@repo/lint`     | Shared oxlint config                                                      |
| `packages/tsconfig` | `@repo/tsconfig` | Shared TypeScript configs                                                 |

**Workspace manager:** Bun workspaces + Turbo. Package names match directory names (e.g. filter with `--filter=web`).

`apps/web`, `apps/worker`, `apps/indexer`, `packages/api` and `packages/db` each carry an `AGENTS.md` with the conventions and traps of that package (a `CLAUDE.md` beside it imports it). Read it before changing code there.

## Tech Stack

| Category    | Technology                                           |
| ----------- | ---------------------------------------------------- |
| Runtime     | Bun 1.4, TypeScript 7 (strict)                       |
| Frontend    | TanStack React Start, Vite, React 19, Tailwind CSS 4 |
| API         | ORPC (type-safe RPC) with Zod                        |
| Database    | PostgreSQL 18, Drizzle ORM                           |
| Auth        | Better Auth                                          |
| State       | React Query (server), Zustand (client)               |
| Real-time   | Centrifugo (self-hosted), centrifuge-js              |
| i18n        | Inlang (Paraglide)                                   |
| Lint/Format | oxlint, oxfmt                                        |
| Jobs        | `Bun.cron`                                           |
| Indexer     | Subsquid (EVM processor)                             |

App schema lives in `packages/db/src/schema.ts` (plus `auth-schema.ts` and `relation.ts`); the indexer's NFT schema lives in `packages/db/src/indexer/`, written by the indexer, the worker, and the web for `collection` colours only. Uses `citext` for case-insensitive fields. Relations defined via Drizzle relations. Migrations: `packages/db/migrations` and `packages/db/indexer-migrations`.

Shared dependency versions are pinned in the root `package.json` bun **catalog** — new packages should use `"catalog:"` / `"catalog:dev"` rather than repeating a version.

## Commands

All run from monorepo root via Turbo. Filters use package name:

```bash
bun run dev                        # Start all dev servers
bun run dev --filter=web           # Start specific app
bun run build                      # Build all
bun run build --filter=web         # Build specific app
bun run lint                       # Lint all (oxlint)
bun run lint:fix                   # Lint and auto-fix
bun run typecheck                  # Type-check all
bun run test                       # Run tests (bun test)
bun run format                     # Format all (oxfmt)
```

Database tasks live in `@repo/db` and are run with bun's workspace filter, not Turbo:

```bash
bun run --filter=@repo/db db:generate   # Generate migration from schema
bun run --filter=@repo/db db:migrate    # Apply migrations (needs approval)
bun run --filter=@repo/db db:push       # Push schema directly (needs approval)
bun run --filter=@repo/db db:studio     # Drizzle Studio
```

The checks are `lint`, `typecheck` and `test`; `bun run check` runs all three in one Turbo run, and CI runs it too. Tests use `bun test`, sit beside the code as `*.test.ts`, and cover pure modules only: the root `.env` is production, so a test never touches the database, Redis or the Cosmo API. To test logic that lives in a hook or a job, move it into a module with no such imports (as `apps/worker/src/lib/serial-math.ts` and `apps/web/src/features/activity/live-feed.ts` do) and test that. `bun run knip` (config in `knip.json`) reports unused files, exports and dependencies. It is advisory, not a gate. Unused exports in the vendored `components/ui` files are ignored, since those files stay verbatim.

Hooks run the checks early. lefthook (`lefthook.yml`) formats and lints staged files on commit, each package's lint from its own directory, and runs `bun run check` on push. Claude Code's hooks (`.claude/settings.json`) format each edited file, lint the turn's changed files before it ends, block database writes aimed at production, and hold an edit to a React component in `apps/web` until the agent has loaded `vercel-react-best-practices` (`require-react-skill.ts`, per session and per subagent).

## Skills and specs

`apps/web/src/components/ui/*` are vendored registry copies; `apps/web/src/components/ui/README.md` lists the only local edits and how to update them.

Skills live once under `.agents/skills/<name>` (agent-neutral) with `.claude/skills/<name>` a relative symlink to them, pinned in `skills-lock.json`, all committed so every worktree carries them. Third-party skills are advice, not authority: where one contradicts this file or a package `AGENTS.md`, the project document wins. The usual conflicts: commit only when the user asks, however often a skill says to commit; tests cover pure modules only, whatever `test-driven-development` asks of the rest; a "spec" is an OpenSpec change, never a `SPEC.md`. `using-agent-skills` routes a task to a skill; skills it names that are not installed here do not apply. Invoke the one for the layer being touched:

| Layer or task                                       | Skills                                                                                         |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Routes, loaders, `validateSearch`                   | `router-core`, `tanstack-router-best-practices`                                                |
| A loader or component reading React Query           | `router-query` (`queryClient.query`, `staleTime: "static"`, SSR dehydration)                   |
| Server functions, SSR, entry points                 | `start-core`, `tanstack-start-best-practices`                                                  |
| Any `.tsx` change in `apps/web`                     | `vercel-react-best-practices` first; `vercel-composition-patterns` when props or an API change |
| Writing new UI code                                 | `frontend-ui-engineering`, then the `better-*` skill of each domain it touches                 |
| Page titles, descriptions, canonical, Open Graph    | `fixing-metadata`                                                                              |
| ORPC procedures, module boundaries, shared types    | `api-and-interface-design`                                                                     |
| Better Auth server and client                       | `better-auth-best-practices`; `email-and-password-best-practices` for sign-in and passwords    |
| Drizzle schema, raw SQL, indexes                    | `supabase-postgres-best-practices` (Postgres anywhere)                                         |
| Bun APIs, `bun test`, `Bun.cron`                    | `bun-runtime`                                                                                  |
| A library API you have not checked this session     | `source-driven-development`, fetching docs through `ctx7`                                      |
| A change touching more than one file                | `incremental-implementation`, with `test-driven-development` for pure logic                    |
| Reviewing or polishing a screen or flow             | `better-interface`, which loads the six `better-*` domain skills itself                        |
| One UI domain, or a targeted fix                    | that domain's `better-*` skill alone; `fixing-accessibility` for a one-file accessibility fix  |
| Holding a web screen to `apps/web/DESIGN.md`        | `impeccable` (`critique`, `polish`, `audit`); a user-level skill, so not in every checkout     |
| Colour tokens, contrast, light/dark tints           | `oklch-skill`                                                                                  |
| Checking a change in the running app                | `browser-testing-with-devtools`                                                                |
| Something broken, slow or throwing                  | `debugging-and-error-recovery` first                                                           |
| Reviewing a branch or a change                      | `code-review-and-quality`; suggest `/interface-review` for its UI                              |
| Code that works but reads badly                     | `code-simplification`                                                                          |
| Auth, user input, sessions, third-party calls       | `security-and-hardening`; the `security-auditor` agent for a full audit                        |
| Core Web Vitals, slow queries, bundle size          | `performance-optimization`; the `web-performance-auditor` agent for a full audit               |
| Branches, commit messages, splitting work           | `git-workflow-and-versioning`                                                                  |
| Recording a decision or its reasoning               | `documentation-and-adrs`                                                                       |
| Passing work to another agent or session            | suggest `/handoff`                                                                             |
| Parallel work across agents or worktrees            | `orchestration` to supervise Orca workers; `orca-cli` to hand off a whole worktree             |
| A merge conflict                                    | `resolving-merge-conflicts` (`routeTree.gen.ts`, `paraglide/` are regenerated, never merged)   |
| Editing this file, a skill, an agent or `openspec/` | `writing-for-agents`                                                                           |

`better-interface` loads `better-accessibility`, `better-layout`, `better-writing`, `better-typography`, `better-colors` and `better-ui` itself, so invoke it on its own; it reports without editing unless you also ask for the fixes. `better-accessibility` owns the accessibility rules the review applies, and `fixing-accessibility` stays the one-file fixer.

The app's look is set in `apps/web/AGENTS.md` (Look), and UI work follows it. Design skills that bring a look of their own (`frontend-design`, the taste skills) are turned off here through `skillOverrides` and `enabledPlugins` in `.claude/settings.json`. Four skills are started by the user typing `/<name>`, so suggest them and let the user run them: `handoff`, `interface-review`, `state-machine` (every state of one component on a scratch page, behind a switcher) and `break` (one component under worst-case content). Suggest the last two when a component's states or edge cases are the work, and delete their scratch route when the user is done with it.

The `addyosmani/agent-skills` skills read their checklists from `.agents/references/` (security, performance, accessibility, testing, definition of done) and the two agents in `.claude/agents/` from there too. `skills-lock.json` does not track those files: refresh them from that repository's `references/` by hand.

Install a new skill with `npx skills@latest add <owner/repo> -s <skill> -a claude-code -y`, read the whole skill, move the directory to `.agents/skills/` and replace it with the symlink, then commit it with `skills-lock.json`. `npx skills@latest update -p -y` refreshes them all; it warns that `resolving-merge-conflicts` was deleted upstream, and the local copy stays.

Specs use OpenSpec, for a change to behaviour that a spec under `openspec/specs/` describes or that spans features: `/opsx:propose` → review the change under `openspec/changes/` → `/opsx:apply` → `/opsx:archive`. A fix or a change inside one feature goes straight in, through `incremental-implementation`. `openspec/config.yaml` carries the project context every change is written against. Archived changes are pruned: once a change is archived its deltas live in the main specs, and its proposal and design in git history (the tag `openspec-archive-2026-10-19` holds every change archived up to that date), so read a past change with `git log -- openspec/changes/archive/<name>` or `git show <tag>:<path>`. The `openspec-*` skills and `opsx` commands under `.claude/` are `openspec update` output — regenerate them, never edit or symlink them.

Worktrees come from Orca: `orca.yaml` runs `scripts/setup-worktree.sh` in each new one, which copies the main checkout's `.env` and `.env.local`, runs `bun install` and installs the git hooks. Any other git worktree gets none of that until the script runs in it; the script assumes nothing about Orca.

## Code Style

Enforced by oxlint (`packages/lint/oxlint.config.ts`) and oxfmt (`oxfmt.config.ts`). TS strict mode is on. Module resolution: `bundler` (no `.js` extensions on imports).

Every package extends the shared oxlint baseline from its own config file (`oxlint.config.ts` in apps that set `"type": "module"`, `oxlint.config.mts` elsewhere) and depends on `@repo/lint`. A new package needs both, otherwise oxlint silently falls back to its built-in defaults. The baseline sets `categories.correctness: "error"`, so correctness violations fail CI; everything else is a warning. The React Compiler runs in `apps/web`, so `react/set-state-in-effect` and `react/refs` are errors; `react/incompatible-library` stays a warning, since the compiler only skips a component that uses such a library.

Conventions no built-in rule can check are local rules in `packages/lint/plugin.ts` (`repo/*`), each tested in `plugin.test.ts` through the real CLI. When a fix corrects a mistake an agent can repeat, add a rule there rather than a line to an `AGENTS.md`.

- Path alias: `@/*` → `src/`
- In `packages/lib` and `packages/cosmo`, code that needs the server (the database, Redis, secrets, `process.env`) goes in `src/server/` (`@repo/lib/server/*`, `@repo/cosmo/server/*`); the rest is shared with the browser. The web build refuses a client import of `src/server/`, `packages/db` or `packages/api/src` outside `schemas/` and `constants.ts` (`importProtection` in `apps/web/vite.config.ts`)
- Prefer TS type inference from Zod schemas over manual type declarations
- A comment states a non-obvious why: a workaround, an invariant, a trap. Vendored files (`apps/web/src/components/ui/*`) keep their comments as they are
- In Tailwind, prefer theme-based spacing (e.g. `p-2`) over arbitrary values (`p-[8px]`)
- oxfmt handles all formatting — do not add Prettier or Biome

## Environment

A single root `.env`, copied from `.env.example`, is shared by every app. Package scripts load `--env-file=../../.env --env-file=../../.env.local`: an optional, gitignored root `.env.local` overrides it per variable, so a `DATABASE_URL` there keeps the dev servers and `db:*` scripts on a local database instead of production. Key variables:

- `DATABASE_URL` — main PostgreSQL connection
- `INDEXER_DATABASE_URL` — indexer PostgreSQL connection
- `REDIS_URL` — Valkey (Redis-compatible) connection: caches, rate limits, and the indexer's `transfers` channel
- `CENTRIFUGO_URL`, `CENTRIFUGO_API_KEY`, `CENTRIFUGO_TOKEN_SECRET` — the real-time server: web and the worker publish through its server API, and browsers connect at `/connection` on the site's origin with a token from `realtime.token`. Locally these live in `.env.local`; never point a local Centrifugo at the Valkey in the root `.env`
- `BETTER_AUTH_SECRET` — auth encryption key
- `SITE_URL` — public origin, read at runtime: Better Auth's base URL and the only origin it accepts; the client uses the page's own origin, so no build bakes a domain in
- `COSMO_KEY` — encrypted API key for Cosmo SDK
- `COSMO_PROXY` — optional HTTP proxy for Cosmo API calls only (the `browser` service leaves through it too)
- `COSMO_SESSION_KEY` — 32 bytes in base64 (`openssl rand -base64 32`, never `COSMO_KEY`) that seals connected accounts' Cosmo cookies in `cosmo_session`; read by web and worker. Unset, connecting is unavailable and the worker's `collection-media` job stays off. A changed key leaves older rows unreadable until their owners reconnect
- `COSMO_BROWSER_URL`, `COSMO_BROWSER_TOKEN` — the `browser` service's websocket (`ws://browser:3000?token=<COSMO_BROWSER_TOKEN>`; locally `ws://127.0.0.1:3001?token=…`) and the token compose requires to start it; the web mints Cosmo's reCAPTCHA token there for QR sign-in
- `COSMO_SESSION_KEEPALIVE` — `on` keeps live Cosmo sessions in use between syncs; unset or `off` is off, any other value is off with a warning. Worker only, read once per start; see `apps/worker/AGENTS.md` (Collection media).
- `COSMO_OBJEKT_WRITES` — comma list of the indexer writes taken from connected accounts' objekt reads: `anchors`, `online-anchors`, `untransferable`, `transferable`. Empty records and reports only. Read by worker and web, so restart them together (the plan script ignores it and plans as if every word were on); read `apps/worker/AGENTS.md` (Cosmo objekt data) before enabling a word

Full list in `.env.example`.

`apps/web` compiles Paraglide messages into `src/paraglide`, generated output never edited by hand; same for `src/routeTree.gen.ts`. Web's `lint`, `typecheck` and `test` import it, so Turbo runs `paraglide:compile` before each (`apps/web/turbo.json`); run one of them straight from `apps/web` and `bun run paraglide:compile` comes first.

## Docker

`docker-compose.yml` provides the full stack: web (port 3000, built from `apps/web/Dockerfile`), worker, indexer processor, `browser` (headless Chromium from browserless that mints the reCAPTCHA token for Cosmo QR sign-in over CDP; no published port, reached at `COSMO_BROWSER_URL`), two PostgreSQL instances each behind pgbouncer, Valkey, and Centrifugo. `erpc` (eRPC 0.5, config in `erpc/erpc.yaml`, no published port) is an optional RPC proxy over several Base nodes: it is used only when `INDEXER_RPC_ENDPOINT` is `http://erpc:4000/main/evm/8453`, and the paid node's URL goes in `ERPC_PRIMARY_ENDPOINT`. Check a config change with `docker run --rm -e ERPC_PRIMARY_ENDPOINT=https://mainnet.base.org -v "$PWD/erpc/erpc.yaml:/erpc.yaml:ro" ghcr.io/erpc/erpc:0.5.0 /erpc-server validate /erpc.yaml`. S3 storage and mail are external services configured through `.env`. Running Centrifugo locally, or changing `centrifugo/config.json`: read Centrifugo in `apps/web/AGENTS.md` first.

## Error tracking

Sentry (sentry.io, hosted; the official `@sentry/*` SDKs, pinned in the catalog), with no server of its own in `docker-compose.yml`. `SENTRY_DSN` is the web project's DSN and `WORKER_SENTRY_DSN` the worker's, as Sentry shows them, plus `SENTRY_ENVIRONMENT` and `SENTRY_RELEASE`. Unset, every SDK stays off. Every event passes the scrubber in `@repo/lib/error-scrub`. Adding a capture, a private field or a new error path: read Error tracking in `apps/web/AGENTS.md` first, which holds what is reported, the privacy rules, the browser tunnel and source maps.

## CI/CD

`.github/workflows/docker-ci.yml` — on push/PR to main: detects changed apps, runs the format check and `bun run check`, and beside them builds the `web` Docker image (from `apps/web`) when web changed. On main the image is pushed as `:<sha>`, and `tag-latest` moves `:latest` to it only once the checks pass, since production pulls `:latest` by hand. Worker, indexer and migrate images are not built in CI; they are built on the VPS.

## Behavior

- Never `git commit`, `git push`, or run DB migrations without explicit approval
- Never edit past migrations — always create new ones
- Only change what you're asked to change
