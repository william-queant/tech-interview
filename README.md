# Tech interview: full-stack TypeScript monorepo

A Fastify API and a React app sharing one set of Zod schemas, in a pnpm workspace.

## Quick start

```bash
pnpm install
pnpm dev          # API on http://localhost:3001, web on http://localhost:5173
```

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
  web/            React 19 + Vite + TanStack Query + Tailwind v4
    src/lib/api.ts         typed fetch wrapper
    src/features/tasks/    query hooks, component, tests
packages/
  shared/         Zod schemas + types: the API contract used by both apps
```

Request flow: `TaskList form → useCreateTask → POST /api/tasks → Zod validation → repository → SQLite`.

## Scripts

| Command                        | What it does                                       |
| ------------------------------ | -------------------------------------------------- |
| `pnpm dev`                     | Run the API and web app in watch mode              |
| `pnpm check`                   | Format check, lint, typecheck, all tests (CI gate) |
| `pnpm test`                    | All unit tests (Vitest)                            |
| `pnpm --filter api test:watch` | API tests in watch mode                            |
| `pnpm db:generate`             | Generate a migration after editing the DB schema   |
| `pnpm --filter web build`      | Production build of the web app                    |

## Quality pipeline

| Stage                 | When                       | Tooling                                               |
| --------------------- | -------------------------- | ----------------------------------------------------- |
| Format + lint on save | every file edit by Claude  | `.claude/hooks/format-on-edit.mjs` (Prettier, ESLint) |
| Typecheck + tests     | end of each Claude turn    | `.claude/hooks/verify-on-stop.mjs`                    |
| Pre-commit            | `git commit`               | simple-git-hooks: lint-staged, typecheck, tests       |
| Code review           | `/pipeline` in Claude Code | `code-reviewer` agent on the diff, then commit        |
| CI                    | push / pull request        | GitHub Actions: `pnpm check` + web build              |

## Adding a feature

Mirror the `tasks` feature, from the contract outward:

1. Schema in `packages/shared/src/<feature>.ts`
2. Table in `apps/api/src/db/schema.ts`, then `pnpm db:generate`
3. Repository + routes + tests in `apps/api/src/<feature>/`, registered in `app.ts`
4. Query hooks + component + tests in `apps/web/src/features/<feature>/`

In Claude Code, `/new-feature <name> [field:type ...]` does this end to end.
