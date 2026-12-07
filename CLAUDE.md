# CLAUDE.md

Full-stack TypeScript monorepo (Bun workspaces), used for a live-coding technical test.
Speed matters, and so does code the interviewer can read.

## Where things are written

| Kind                                  | Lives in                                                       |
| ------------------------------------- | -------------------------------------------------------------- |
| **Rules**: how code must look         | `docs/coding-practices.md` only (imported at the end)          |
| **Procedures**: how to do a task      | Skills: `/new-feature`, `/mockup`, `/pipeline`, `/walkthrough` |
| **Roles**                             | Agents: `code-reviewer` (read-only review), `test-writer`      |
| **Map**: layout, commands, automation | This file                                                      |

The rules win over any skill and over general best-practice advice. When the user states a new
practice, add it to `docs/coding-practices.md` once, plus an ESLint rule in `eslint.config.js`
when one can enforce it. Never copy a rule into a skill, an agent or this file: point to its
section instead (for example "rule 2", "§14").

## Layout

- `packages/shared`: Zod schemas and inferred types, the API contract. Imported as TS source by
  both apps (no build step).
- `apps/api`: Fastify 5 on port 3001, run by Bun in dev. `src/app.ts` builds the app (testable
  via `inject`), `src/server.ts` listens, `src/errors.ts` holds `NotFoundError` and
  `errorHandler`. One folder per feature, `src/<feature>/`, holding `<feature>.repository.ts`,
  `<feature>.routes.ts` and `<feature>.routes.test.ts`. Drizzle ORM + SQLite (libsql), schema in
  `src/db/schema.ts`, migrations in `drizzle/` (applied at startup).
- `apps/web`: React 19 + Vite on port 5173 (proxies `/api` to 3001), TanStack Query, Radix
  Themes, Zustand. One folder per feature, `src/features/<feature>/`, holding
  `<feature>.api.ts`, an optional `<feature>.store.ts`, `<Name>List.tsx` and its tests. Shared
  components in `src/components/` (the root `ErrorBoundary`), the fetch wrapper in
  `src/lib/api.ts`, test helpers in `src/test/`.
- **The app starts empty**: an empty page, and an API with only `GET /api/health`. The
  reference feature **`tasks`** (full CRUD, tested) lives in
  `.claude/skills/new-feature/reference/`, outside the build. Mirror it for anything new, or
  use `/new-feature`.

## Commands

Package manager and script runner: **Bun**. Always use `bun run <script>`.

- `bun run dev`: API and web together
- `bun run check`: format check, lint, typecheck and all tests (the CI gate)
- `bun run test`, `bun run typecheck`, `bun run lint`, `bun run format`
- `bun run --filter api test`, `bun run --filter web test`: one app only (append a file path
  or `-t "<name>"` to narrow it)
- `bun run db:generate`: create a migration after editing `apps/api/src/db/schema.ts`
- Add a dependency: `cd apps/api && bun add <pkg>` (or `bun add -d` for dev). Shared tooling
  goes at the root.

**Never run `bun test` or `bun build`.** Those are Bun's built-in test runner and bundler, not
this repo's scripts. Tests are Vitest: `bun run test`.

## Automation (already wired; don't duplicate it)

- After each file edit, a hook runs Prettier + ESLint `--fix` and reports any remaining
  lint errors to you.
- When you finish a turn that changed code, a hook runs typecheck + tests and sends you
  back to fix failures.
- git pre-commit runs lint-staged, typecheck and tests.

## Working style for the interview

Make small, reviewable steps. Say what you are about to do in one line, then do it. After
a feature, run `/pipeline`. Keep explanations short, because the user is talking to an interviewer.

## Rules

@docs/coding-practices.md
