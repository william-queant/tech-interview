---
name: new-feature
description: Scaffold a full-stack feature end to end (shared Zod schema, DB table and migration, API repository, routes and tests, web hooks, component and tests) by mirroring the `tasks` reference feature kept in this skill's `reference/` folder. Use when asked to add a new resource, entity, endpoint set, CRUD screen or "feature X".
argument-hint: <feature-name> [field:type ...]
---

# New full-stack feature: $ARGUMENTS

Mirror the `tasks` reference feature in `reference/` next to this file. Its `README.md` maps
each file to where its counterpart goes in the app. Keep the same file names (with the new
name) and the same structure, and read each reference file before writing its counterpart.
Every file follows `docs/coding-practices.md`; the steps name the sections that matter most.

Use a singular PascalCase type (`Product`), a plural lowercase route and table (`/products`,
`products`), and a camelCase folder name. If the arguments give no fields, infer sensible ones
from the name and state your assumption in one line. Don't stop to ask unless the request is
ambiguous.

## Steps (in order, test-first where it is cheap)

1. **Shared contract**: `packages/shared/src/<name>.ts`, copied from
   `reference/shared/tasks.ts`: `XSchema`, `CreateXSchema`, `UpdateXSchema`, `XIdParamsSchema`
   and their inferred types. Export it from `packages/shared/src/index.ts`. If the entity has a
   status or lifecycle, put its state machine here too (rule 1).
2. **DB table**: add it to `apps/api/src/db/schema.ts` (example: `reference/api/schema.ts`),
   run `bun run db:generate`, and check the SQL in `apps/api/drizzle/` (§12).
3. **API tests first**: `apps/api/src/<name>/<name>.routes.test.ts`, mirroring
   `reference/api/tasks.routes.test.ts`. List, create, get, update, delete, 400, 404, and 409
   if there is a state machine (§20).
4. **Repository**: `apps/api/src/<name>/<name>.repository.ts`, mirroring
   `reference/api/tasks.repository.ts` (§12).
5. **Routes**: `apps/api/src/<name>/<name>.routes.ts`, mirroring
   `reference/api/tasks.routes.ts` (§9–11). Register them in `apps/api/src/app.ts` where the
   comment shows, and destructure `db` in `buildApp` if it isn't yet.
6. Run `bun run --filter api test` until green.
7. **Web data hooks**: `apps/web/src/features/<name>/<name>.api.ts`, mirroring
   `reference/web/tasks.api.ts` (§14).
8. **Web UI**: `apps/web/src/features/<name>/<Name>List.tsx`, mirroring
   `reference/web/TaskList.tsx` (§13–19), and `<Name>List.test.tsx` (§20). Add
   `<name>.store.ts` only if some client state must survive a reload (§13). Mount the component
   inside the `Section` in `apps/web/src/App.tsx`. If a Figma frame exists for it, follow
   `/mockup` Mode B.
9. Run `bun run check` and fix until green.

## Done means

- `bun run check` passes (format, lint, typecheck, tests).
- Reply with a 3-line summary: endpoints added, UI added, tests added.
  Suggest `/pipeline` to review and commit.
