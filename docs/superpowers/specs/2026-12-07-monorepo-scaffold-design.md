# Monorepo scaffold for a live-coding technical test

Date: 2026-12-07 · Status: approved

## Goal

A small full-stack TypeScript monorepo that can be explained in about two minutes and
extended live, quickly, with AI assistance. It also simulates a production pipeline:
automatic formatting, linting, type checking, unit tests and code review.

## Decisions

| Topic        | Choice                                                                                   | Why                                                            |
| ------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Monorepo     | Bun workspaces (package manager + script runner), no Turborepo/Nx                        | Fast installs, nothing extra to explain                        |
| Backend      | Fastify 5 + TypeScript, run with `bun --watch` (from the repo root, to watch `shared`)   | Light, fast to write live, no TS build step                    |
| Validation   | Zod schemas in `packages/shared`, Fastify Zod type provider                              | One schema validates the API and types the UI                  |
| Database     | SQLite via libsql + Drizzle ORM                                                          | No Docker, prebuilt Windows binaries, Postgres later if needed |
| Frontend     | React 19 + Vite + TanStack Query + Radix Themes (+ Radix Icons)                          | Matches the user's Figma Radix kit one to one                  |
| Client state | Zustand + `persist` for state that survives reloads; server data stays in TanStack Query | User's choice; small, explainable                              |
| Tests        | Vitest everywhere; `app.inject()` + in-memory DB for the API; Testing Library for the UI | Fast, no ports, no shared state                                |
| Out of scope | Auth, Docker, deployment                                                                 | Too slow to set up live                                        |

## Layout

```
apps/api       Fastify API (port 3001), feature folders: src/<feature>/
apps/web       React SPA (port 5173), /api proxied to 3001, src/features/<feature>/
packages/shared  Zod schemas + inferred types, consumed as TS source (no build)
.claude/       Claude Code skills, agents and hooks (the "pipeline")
```

Example feature: `tasks` CRUD (`id`, `title`, `done`, `createdAt`), from end to end.

## Pipeline simulation

| Stage                 | Trigger                                                               | What runs                                                              |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Format + lint on save | Claude Code `PostToolUse` hook after each file edit                   | Prettier write, ESLint fix, remaining errors fed back to Claude        |
| Unit tests (CI)       | Claude Code `Stop` hook when Claude finishes a turn with code changes | `typecheck` + `test`; failures block Claude until fixed (one retry)    |
| Pre-commit gate       | git `pre-commit` hook                                                 | lint-staged, typecheck, tests                                          |
| Code review (PR)      | `/pipeline` skill                                                     | full checks, then the `code-reviewer` agent on the diff, then a commit |
| CI                    | GitHub Actions                                                        | `bun run check` on push and pull request                               |

Productivity helpers: `/new-feature <name>` skill (scaffolds an end-to-end feature from
the `tasks` example) and a `test-writer` agent.

## Acceptance

- `bun install`, `bun run dev` start both apps; the UI lists, creates, toggles and deletes tasks.
- `bun run check` (format, lint, typecheck, test) passes.
- Tests stay on Vitest (jsdom for the web app); `bun test` is guarded with a helpful error.
- Hooks, skills and agents load in Claude Code.
