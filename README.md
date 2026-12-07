# Tech interview: full-stack TypeScript monorepo

A Fastify API and a React app sharing one set of Zod schemas, in a Bun workspace.

## Quick start

Requires [Bun](https://bun.sh) ≥ 1.2 and Node ≥ 22 (Vitest, ESLint and Vite run on Node).

```bash
bun install
bun run dev       # API on http://localhost:3001, web on http://localhost:5173
```

> Use `bun run test`, not `bun test`: the second one is Bun's own test runner, and this repo uses Vitest.

Open http://localhost:5173: the app starts as an empty page, ready for whatever gets built.
The API answers `GET /api/health`.

## Structure

```
apps/
  api/            Fastify 5 + Drizzle ORM + SQLite (libsql)
    src/app.ts      buildApp(): plugins, error handler, routes (testable with inject)
    src/errors.ts   NotFoundError + errorHandler (shared error shape)
    src/server.ts   starts the server
    src/db/         schema + client (migrations applied at startup)
    drizzle/        generated SQL migrations
  web/            React 19 + Vite + TanStack Query + Radix Themes + Zustand
    src/lib/api.ts         typed fetch wrapper
    src/components/        shared components (root ErrorBoundary)
    src/test/              test helpers: renderWithClient, mockFetch, jsdom polyfills
packages/
  shared/         Zod schemas + types: the API contract used by both apps
docs/
  coding-practices.md      house style (see below)
.claude/          Claude Code hooks, skills and agents (see below)
```

Request flow of a feature: `form → useCreateX → POST /api/x → Zod validation → repository → SQLite`.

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

Each feature gets one folder per app. Mirror the tested `tasks` reference feature in
[.claude/skills/new-feature/reference/](.claude/skills/new-feature/reference/), from the
contract outward:

1. Schema in `packages/shared/src/<feature>.ts`
2. Table in `apps/api/src/db/schema.ts`, then `bun run db:generate`
3. Repository + routes + tests in `apps/api/src/<feature>/`, registered in `app.ts`
4. Query hooks + component + tests in `apps/web/src/features/<feature>/`

In Claude Code, `/new-feature <name> [field:type ...]` does this end to end.

## Coding practices

Every coding rule lives in one file, [docs/coding-practices.md](docs/coding-practices.md):

- **House style:** state machines for anything with a lifecycle; early returns and never
  `else` (one ternary, or a lookup object with a `??` default); spread, never mutating shared
  data; array chains, with long or heavy chains folded into one `reduce`; small, explicit code.
- **General, API, web and test rules:** naming, types, errors, REST, database, state, data
  fetching, Radix UI, forms, performance, accessibility, tests.

ESLint enforces part of the house style: no `else`, no nested ternaries, spread over
`Object.assign`/`.apply`. The `code-reviewer` agent checks the rest.

## Claude Code: skills and agents

| Type it               | What it does                                                        |
| --------------------- | ------------------------------------------------------------------- |
| `/new-feature <name>` | Full-stack feature (schema, DB, API, UI, tests) from the reference  |
| `/mockup`             | Design a screen in Figma with Radix, or build a Figma frame in code |
| `/pipeline`           | Checks, code review, then a commit. Only you can start it           |
| `/walkthrough`        | Talking points to explain the changes. Only you can start it        |

Claude also uses two agents: `code-reviewer` (read-only review of the diff) and `test-writer`
(writes and runs tests, never touches production code). Ask for them in plain words: "review my
changes", "write tests for X".

`CLAUDE.md` is the map (layout, commands, automation). Skills are procedures and agents are
roles: they point to sections of `docs/coding-practices.md` and never repeat its rules.
