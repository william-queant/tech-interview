---
name: new-feature
description: Scaffold a full-stack feature end to end (shared Zod schema, DB table and migration, API repository, routes and tests, web hooks, component and tests) by mirroring the `tasks` reference feature. Use when asked to add a new resource, entity, endpoint set, CRUD screen or "feature X".
argument-hint: <feature-name> [field:type ...]
---

# New full-stack feature: $ARGUMENTS

Mirror the `tasks` feature exactly: same file names (with the new name), same
structure, same patterns. Read each `tasks` file before writing its counterpart.
Use a singular PascalCase type (`Product`), a plural lowercase route and table
(`/products`, `products`), and a camelCase folder name.

If the arguments give no fields, infer sensible ones from the name and state your
assumption in one line. Do not stop to ask unless the request is ambiguous.

## Steps (in order, test-first where it is cheap)

1. **Shared contract**: `packages/shared/src/<name>.ts`
   (copy of `packages/shared/src/tasks.ts`): `XSchema`, `CreateXSchema`,
   `UpdateXSchema`, `XIdParamsSchema` and their inferred types. Export it from
   `packages/shared/src/index.ts`. This file is the single source of truth.
2. **DB table**: add the table to `apps/api/src/db/schema.ts`, then run
   `bun run db:generate`. Check that the generated SQL in `apps/api/drizzle/` looks right.
3. **API tests first**: `apps/api/src/<name>/<name>.routes.test.ts`
   (mirror `tasks.routes.test.ts`). Cover list, create, get, update, delete, 400 and 404.
4. **Repository**: `apps/api/src/<name>/<name>.repository.ts`.
5. **Routes**: `apps/api/src/<name>/<name>.routes.ts`. Validate with the shared schemas,
   throw `NotFoundError` for missing rows, and register it in `apps/api/src/app.ts` next to `tasksRoutes`.
6. Run `bun run --filter api test` until green.
7. **Web data hooks**: `apps/web/src/features/<name>/<name>.api.ts` (TanStack Query,
   invalidate the list query on every mutation).
8. **Web UI**: `apps/web/src/features/<name>/<Name>List.tsx`, built only with
   `@radix-ui/themes` components and `@radix-ui/react-icons` (mirror `TaskList.tsx`), and its
   `<Name>List.test.tsx` (use `renderWithClient` + `mockFetch`). Mount the component in
   `apps/web/src/App.tsx`. If a Figma frame exists for it, follow `/mockup` Mode B.
   If the UI needs client state that survives a reload (filter, sort, preference, draft), add
   `<name>.store.ts` with Zustand + `persist` (mirror `tasks.store.ts`), and reset it in the tests.
9. Run `bun run check` and fix until green.

## Done means

- `bun run check` passes (format, lint, typecheck, tests).
- Reply with a 3-line summary: endpoints added, UI added, tests added.
  Suggest `/pipeline` to review and commit.
