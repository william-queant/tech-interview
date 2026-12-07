# Reference feature: `tasks`

A complete, tested CRUD feature (list, create, toggle, delete, persisted filter), kept here as
the template that `/new-feature` copies. The app itself starts empty. These files are **not**
compiled or tested where they are: they passed typecheck and tests in the app at commit
`829a9ea`.

| File here                  | Where its counterpart goes                                 |
| -------------------------- | ---------------------------------------------------------- |
| `shared/tasks.ts`          | `packages/shared/src/<name>.ts` (+ export from `index.ts`) |
| `api/schema.ts`            | a table added to `apps/api/src/db/schema.ts`               |
| `api/tasks.repository.ts`  | `apps/api/src/<name>/<name>.repository.ts`                 |
| `api/tasks.routes.ts`      | `apps/api/src/<name>/<name>.routes.ts`                     |
| `api/tasks.routes.test.ts` | `apps/api/src/<name>/<name>.routes.test.ts`                |
| `web/tasks.api.ts`         | `apps/web/src/features/<name>/<name>.api.ts`               |
| `web/tasks.store.ts`       | `apps/web/src/features/<name>/<name>.store.ts` (optional)  |
| `web/TaskList.tsx`         | `apps/web/src/features/<name>/<Name>List.tsx`              |
| `web/TaskList.test.tsx`    | `apps/web/src/features/<name>/<Name>List.test.tsx`         |

Relative imports in these files (`../app`, `../../lib/api`, `../../test/render`) are written for
their place in the app, so they resolve once copied there.
