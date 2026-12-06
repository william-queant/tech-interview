# CLAUDE.md

Full-stack TypeScript monorepo (pnpm workspaces), used for a live-coding technical test.
Speed matters, and so does code the interviewer can read. Prefer the simplest thing that is correct.

## Layout

- `packages/shared`: Zod schemas and inferred types. **The single source of truth for API
  contracts.** Imported as TS source by both apps (no build step).
- `apps/api`: Fastify 5 on port 3001. `src/app.ts` builds the app (testable via `inject`),
  `src/server.ts` listens. One folder per feature: `src/<feature>/{<feature>.repository.ts,
<feature>.routes.ts, <feature>.routes.test.ts}`. Drizzle ORM + SQLite (libsql), schema in
  `src/db/schema.ts`, migrations in `drizzle/` (applied at startup).
- `apps/web`: React 19 + Vite on port 5173 (proxies `/api` to 3001), TanStack Query, Tailwind v4.
  One folder per feature: `src/features/<feature>/{<feature>.api.ts, <Name>List.tsx, *.test.tsx}`.
- Reference feature: **`tasks`**. Mirror it for anything new (or use `/new-feature`).

## Commands

- `pnpm dev`: API and web together
- `pnpm check`: format check, lint, typecheck and all tests (the CI gate)
- `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format`
- `pnpm --filter api test`, `pnpm --filter web test`: one app only
- `pnpm db:generate`: create a migration after editing `apps/api/src/db/schema.ts`

## Conventions

- Validate every request with a schema from `@app/shared`, and declare response schemas too.
- Missing resource: `throw new NotFoundError('Thing', id)`. `errorHandler` formats every error
  as `{ error, message, details? }`. Do not hand-roll error responses.
- Web: data access only through hooks in `<feature>.api.ts`. Every mutation invalidates the
  list query. Use accessible labels (tests query by role and label).
- Tests sit next to the code. API tests use `createDb(':memory:')` + `app.inject()`. Web tests
  use `renderWithClient` + `mockFetch` from `apps/web/src/test/render.tsx`. Cover the unhappy
  paths (400, 404, error state, empty state).
- Use `import type` for type-only imports, and avoid `any`. Never weaken or skip a test to go green.

## Automation (already wired; don't duplicate it)

- After each file edit, a hook runs Prettier + ESLint `--fix` and reports any remaining
  lint errors to you.
- When you finish a turn that changed code, a hook runs typecheck + tests and sends you
  back to fix failures.
- git pre-commit runs lint-staged, typecheck and tests.
- Agents: `code-reviewer` (read-only PR review) and `test-writer` (writes and runs tests).
- Skills: `/new-feature`, `/pipeline` (checks, review, commit), `/walkthrough` (talking points).

## Working style for the interview

Make small, reviewable steps. Say what you are about to do in one line, then do it. After
a feature, run `/pipeline`. Keep explanations short, because the user is talking to an interviewer.
