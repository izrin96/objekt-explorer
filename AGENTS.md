# AGENTS.md

**Objekt Tracker**: a web app for exploring Cosmo digital collectibles (Objekts). Bun workspaces + Turbo; package names, scripts and versions are in each `package.json`. `apps/web`, `apps/worker`, `apps/indexer` and `packages/api` each have an `AGENTS.md` with that package's traps: read it before changing code there. How Cosmo's objekts work (classes, spins, grids, serials, reprints), and how sure we are of each fact, is in `docs/objekts.md`.

## Checks

`bun run check` (lint, typecheck, test) is the gate, in CI and on push. Lint rules, including the repo's own conventions (`packages/lint/plugin.ts`, `repo/*`), and the structure test (`packages/lint/structure.test.ts`) enforce what used to be written here; a fix that corrects a repeatable mistake becomes a rule or a test there, not a line in a doc.

The root `.env` is **production**. Read a database with `bun run db:read <prod|prod-indexer|local> "<sql>"` (read-only, 30 s limit); never take an address out of an env file by hand. Tests cover pure modules only (lint bans database, Redis and server imports in `*.test.ts`): to test logic in a hook or a job, move it into a module with no such imports and test that. A gitignored root `.env.local` overrides `.env` per variable; a local `DATABASE_URL` there keeps dev servers and `db:*` scripts off production.

Generated, never hand-edited: `apps/web/src/paraglide/` and `apps/web/src/routeTree.gen.ts` (regenerate them; in a merge conflict too), and the `openspec` and `openspec-*` skills (`openspec update` output). `apps/web/src/components/ui/*` are vendored registry copies, verbatim except for the edits `structure.test.ts` lists; their `README.md` has the update steps.

## Behaviour

- On a change's own branch in its own workspace, commit without asking. On `main`, commit or merge only when the user asks, and commit only the files named.
- Before writing or changing code, load the `ponytail` skill at its `full` level. This repo's rules win over it, and its `shortcut:` notes go in your report, not in a code comment.
- Before asking to merge into `main`, run the `deslop` skill on the branch and commit what it changes, then have it reviewed: the `code-reviewer` agent, the `pstack:no-comments` skill, and the `ui-reviewer` agent when a screen or its text changed. Tell each reviewer to end its report with `Reviewed: <code|comments|interface> <base sha>..<head sha>`; `.claude/hooks/guard-merge.ts` blocks an agent's merge or push without it. Screens are built by the `ui-builder` agent. Both UI agents load skills from the user's own folder (`npx skills add jakubkrehel/skills -g`, `npx skills add vercel-labs/agent-skills -g`, and `deslop`). `ponytail` lives there too (`npx skills add DietrichGebert/ponytail -g`).
- Push or run a migration only when the user asks.
- A question gets an answer, not a change.
- A migration that has shipped is never edited; write a new one.
- A spec is an OpenSpec change (`/openspec-propose` → `/openspec-apply-change` → `/openspec-archive-change`), for a change to behaviour that `openspec/specs/` describes or that spans features. A fix inside one feature goes straight in.

## Environment traps

`.env.example` lists every variable. What it cannot say:

- Make a workspace with `orca worktree create --base-branch <commit sha> --setup run`; when Orca isn't running, `git worktree add` and then `scripts/setup-worktree.sh` in it. The setup copies `.env` and `.env.local`; without `.env.local` the workspace uses the production database.
- Name a test database after its workspace, `<folder with - as _>__<anything>` (`trade_row_hints__offers`): removing the workspace drops it.
- Remove a finished workspace with `orca worktree rm --worktree "path:<path>" --run-hooks --delete-branch`: `--run-hooks` stops its dev servers and drops its test databases. Remove the ones you made as soon as their merge into `main` is pushed, without being asked; name any other finished one to the user.
- `COSMO_SESSION_KEY` seals connected accounts' Cosmo cookies; changing it leaves older rows unreadable until their owners reconnect.
- `COSMO_OBJEKT_WRITES` is read by worker and web: restart both together, and read `apps/worker/docs/cosmo-objekts.md` (Cosmo objekt data) before enabling a word.
- A local Centrifugo never points at the Valkey in the root `.env`. Centrifugo reads `centrifugo/config.json` only on start: after a change, restart it (on production before deploying the web that relies on it); the production setup is in `design/realtime-centrifugo-deploy.md`.
- Every Sentry event passes the scrubber in `@repo/lib/error-scrub`; a new private field joins its key lists.
