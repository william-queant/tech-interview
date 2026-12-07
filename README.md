# Tech interview: full-stack TypeScript monorepo

A Fastify API and a React app sharing one set of Zod schemas, in a Bun workspace.

## Quick start

Requires [Bun](https://bun.sh) ≥ 1.2 and Node ≥ 22 (Vitest, ESLint and Vite run on Node).

```bash
bun install
bun run dev       # API on http://localhost:3001, web on http://localhost:5173
```

> Use `bun run test`, not `bun test`: the second one is Bun's own test runner, and this repo uses Vitest.

Open http://localhost:5173. The example `tasks` feature lists, creates, toggles and deletes tasks.

## Structure

```
apps/
  api/            Fastify 5 + Drizzle ORM + SQLite (libsql)
    src/app.ts      buildApp(): plugins, error handler, routes (testable with inject)
    src/server.ts   starts the server
    src/db/         schema + client (migrations applied at startup)
    src/tasks/      feature folder: repository, routes, tests
    drizzle/        generated SQL migrations
  web/            React 19 + Vite + TanStack Query + Radix Themes + Zustand
    src/lib/api.ts         typed fetch wrapper
    src/features/tasks/    query hooks, Zustand store (persisted filter), component, tests
packages/
  shared/         Zod schemas + types: the API contract used by both apps
```

Request flow: `TaskList form → useCreateTask → POST /api/tasks → Zod validation → repository → SQLite`.

## Scripts

| Command                           | What it does                                       |
| --------------------------------- | -------------------------------------------------- |
| `bun run dev`                     | Run the API (Bun) and web app (Vite) in watch mode |
| `bun run check`                   | Format check, lint, typecheck, all tests (CI gate) |
| `bun run test`                    | All unit tests (Vitest)                            |
| `bun run --filter api test:watch` | API tests in watch mode                            |
| `bun run db:generate`             | Generate a migration after editing the DB schema   |
| `bun run build`                   | Production build of the web app                    |

## Quality pipeline

| Stage                 | When                       | Tooling                                               |
| --------------------- | -------------------------- | ----------------------------------------------------- |
| Format + lint on save | every file edit by Claude  | `.claude/hooks/format-on-edit.mjs` (Prettier, ESLint) |
| Typecheck + tests     | end of each Claude turn    | `.claude/hooks/verify-on-stop.mjs`                    |
| Pre-commit            | `git commit`               | simple-git-hooks: lint-staged, typecheck, tests       |
| Code review           | `/pipeline` in Claude Code | `code-reviewer` agent on the diff, then commit        |
| CI                    | push / pull request        | GitHub Actions: `bun run check` + web build           |

## Adding a feature

Mirror the `tasks` feature, from the contract outward:

1. Schema in `packages/shared/src/<feature>.ts`
2. Table in `apps/api/src/db/schema.ts`, then `bun run db:generate`
3. Repository + routes + tests in `apps/api/src/<feature>/`, registered in `app.ts`
4. Query hooks + component + tests in `apps/web/src/features/<feature>/`

In Claude Code, `/new-feature <name> [field:type ...]` does this end to end.
