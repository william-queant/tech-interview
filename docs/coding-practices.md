# Coding practices

**This file is the only home for coding rules in this repo.** `CLAUDE.md` is the map (layout,
commands, automation). Skills are procedures and agents are roles: they point to sections here
instead of repeating them. These rules win over any skill and over general best-practice advice.

Examples named `tasks.*` or `TaskList*` are in the reference feature,
`.claude/skills/new-feature/reference/` (the app itself starts empty).

When a new practice comes up, add it here, once. If ESLint can enforce it, add the rule to
`eslint.config.js` too.

| Part             | Sections                                                                       |
| ---------------- | ------------------------------------------------------------------------------ |
| House style      | 1 State machines · 2 Early returns · 3 Spread · 4 Arrays · 5 Small code        |
| General          | 6 Principles · 7 Naming · 8 Types                                              |
| API (`apps/api`) | 9 Contracts · 10 Errors · 11 REST · 12 Database                                |
| Web (`apps/web`) | 13 State · 14 Data fetching · 15 UI · 16 Forms · 17 Errors · 18 Perf · 19 A11y |
| Tests            | 20 Tests                                                                       |

# House style

## 1. State machines for anything with a lifecycle

Use a state machine when something moves through named steps. Examples: an order status
(`draft → submitted → paid → shipped`), a booking, a ticket, a multi-step form, or an async UI
flow that would otherwise need several booleans (`isLoading`, `isError`, `isDone` …). Don't use
one for a single on/off toggle, or for fetching data (TanStack Query already tracks that).

The default is a plain typed transition table, with no library:

```ts
export const ORDER_STATUSES = ['draft', 'submitted', 'paid', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderEvent = 'submit' | 'pay' | 'cancel';

const ORDER_MACHINE: Record<OrderStatus, Partial<Record<OrderEvent, OrderStatus>>> = {
  draft: { submit: 'submitted', cancel: 'cancelled' },
  submitted: { pay: 'paid', cancel: 'cancelled' },
  paid: {},
  cancelled: {},
};

/** Next status, or undefined when the event is not allowed from this status. */
export const nextOrderStatus = (status: OrderStatus, event: OrderEvent) =>
  ORDER_MACHINE[status][event];
```

- **Where it goes.** Put a machine the API enforces in `packages/shared/src/<feature>.ts`, so the
  API and the UI read the same table. Put a UI-only machine in `<feature>.machine.ts`.
- **API.** If an event isn't allowed in the current state, answer `409 Conflict`. The first time
  this comes up, add a `ConflictError` next to `NotFoundError`.
- **UI.** Disable the actions whose event isn't allowed: `!nextOrderStatus(status, 'pay')`.
  If the machine lives only in the UI, use
  `useReducer((s, e) => nextOrderStatus(s, e) ?? s, 'draft')`. A persisted one goes in a Zustand
  store.
- **Tests.** Write one `it.each` row per allowed transition and one per forbidden transition.
- Reach for XState only if the flow needs guards, timers, or parallel states.

## 2. Early returns, never `else`

**Return early as much as possible.** Handle the edge cases and errors first with
`if (…) return` or `if (…) throw`. Then write the main path last, without nesting.

```ts
// ✗ nested
function priceOf(order?: Order) {
  if (order) {
    if (order.items.length > 0) {
      return total(order);
    }
  }
  return 0;
}

// ✓ early returns, main path last
function priceOf(order?: Order) {
  if (!order) return 0;
  if (order.items.length === 0) return 0;
  return total(order);
}
```

**To pick a value or a behaviour, never use `else` / `else if`:**

- **2 cases:** one ternary. Never nest them.
- **3 or more cases:** a lookup object keyed by the case. It can hold values or functions, and
  `??` gives the default.
- **`switch`:** only when each case needs TypeScript to narrow a union, as in
  `switch (event.type)` in a reducer, where every `case` knows that event's exact shape.

```ts
// ✗
if (role === 'admin') label = 'Administrator';
else if (role === 'editor') label = 'Editor';
else label = 'Guest';

// ✓
const ROLE_LABELS: Record<string, string> = { admin: 'Administrator', editor: 'Editor' };
const label = ROLE_LABELS[role] ?? 'Guest';

// ✓ functions work too
const HANDLERS: Record<string, (input: Input) => Result> = { csv: parseCsv, json: parseJson };
const result = (HANDLERS[format] ?? parseText)(input);
```

- **Default case.** Use `??`. It falls back only on `null`/`undefined`. Use `||` only when `''`,
  `0` and `false` should fall back too.
- **Keys from a closed union.** With `Record<Union, …>`, TypeScript requires every key, so you
  need no default. See `FILTERS` in the reference `TaskList.tsx`.
- **Keys from outside** (user input, the URL, an API): look them up with
  `Object.hasOwn(MAP, key)` or a `Map`. Otherwise a key like `constructor` matches the object's
  prototype.

ESLint enforces this rule: `no-restricted-syntax` rejects `else` and `no-nested-ternary` rejects
nested ternaries.

## 3. Spread; never mutate shared data

Copy and merge with spread instead of mutating or using `Object.assign` / `.apply`:

```ts
const updated = { ...task, done: true };
const withNew = [...tasks, newTask];
const headers = { ...defaults, ...init.headers };
fn(...args);
```

- **Never mutate** state, props, function arguments, or data from TanStack Query. On those, use
  the copying array methods: `toSorted`, `toReversed`, `toSpliced`, `with`. Plain `sort` changes
  the array in place, so `useMemo(() => tasks.sort(…))` corrupts the query cache.
- **A value you just created** inside the function may be mutated. One example is the `reduce`
  accumulator (see rule 4).

ESLint enforces part of this rule: `prefer-spread` and `prefer-object-spread`.

## 4. Chain array methods; fold long or heavy chains into `reduce`

- Write array work as a chain (`filter`, `map`, `reduce`, `some`, `find` …) instead of `for`
  loops that push into a variable. Keep `for … of` for steps that must `await` one after another.
- A short, simple chain stays a chain: `tasks.filter((t) => !t.done).map((t) => t.title)`.
- When many array calls are chained, or the `filter`/`map` callbacks are complicated, fold
  them into one `reduce`. That walks the array once, with no throwaway arrays in between. Use
  early returns inside it:

```ts
// ✗ four passes, three throwaway arrays
const lateTotal = orders
  .filter((o) => o.status === 'shipped')
  .filter((o) => isLate(o))
  .map((o) => o.total)
  .reduce((sum, t) => sum + t, 0);

// ✓ one pass
const lateTotal = orders.reduce((sum, o) => {
  if (o.status !== 'shipped' || !isLate(o)) return sum;
  return sum + o.total;
}, 0);
```

- **Watch out inside `reduce`.** Don't spread the accumulator on each step
  (`[...acc, x]`, `{ ...acc, [k]: v }`). That copies it on every item, which is O(n²). The
  accumulator is a new value made by the `reduce`, so `push` into it (or assign a key) and
  return it. This is the one place where rule 3 gives way.

## 5. Small, explicit code

- **No magic numbers.** Name a value whose meaning isn't obvious:
  `const MAX_TITLE_LENGTH = 200`, `const SEARCH_DEBOUNCE_MS = 300`. Put a shared limit in the
  `@app/shared` schema file, so the API and the UI use the same one.
- **Functional state updates.** When the next state depends on the current one, pass a function:
  `setCount((c) => c + 1)`, `set((s) => ({ items: [...s.items, item] }))`.
- **`Promise.all` for independent work.** Only `await` one step after another when the second
  step needs the first one's result:
  `const [users, tasks] = await Promise.all([repo.users(), repo.tasks()]);`
- **Short functions.** If a function or component grows past about 50 lines, split it. A
  component splits into sub-components in the same file (see `NewTaskForm` and `TaskRow` in
  `TaskList.tsx`), and a handler into named helpers.

# General

## 6. Principles

- **Readability first.** Clear names and self-explanatory code. Comments explain the _why_, not
  the _what_: `// Exponential backoff so outages aren't amplified` is useful, `// increment
counter` is noise.
- **KISS.** The simplest thing that is correct. Clear beats clever.
- **DRY on the second time.** Extract a helper or a component the second time the same logic
  appears, not before.
- **YAGNI.** Don't build for needs nobody has stated.
- **JSDoc** only on exported functions whose behaviour isn't obvious from the name and types (see
  `request()` and `mockFetch()`).

## 7. Naming

- Variables say what they hold: `searchQuery`, `totalRevenue` (not `q`, `x`). Booleans start
  with `is` / `has` / `can` / `should`.
- Functions start with a verb: `fetchTasks`, `calculateTotal`, `isValidEmail`. Hooks start with
  `use`, components are PascalCase.
- Constants are `UPPER_SNAKE_CASE`: `MAX_RETRIES`, `TASK_FILTERS`.
- File names follow the feature-folder layout in `CLAUDE.md`.

## 8. Types

- No `any`: use `unknown` and narrow it.
- API types come from the Zod schemas in `@app/shared` (`z.infer`). Never write a second
  interface by hand.
- `import type` for type-only imports (ESLint enforces it).
- Closed sets are unions of string literals, derived from a `const` array when the values are
  also needed at runtime (see `TASK_FILTERS`).

# API (`apps/api`)

## 9. Contracts and validation

- Every route declares its schemas from `@app/shared`:
  `schema: { body, params, querystring, response }`. Never check fields by hand in a handler.
- `packages/shared` is the single source of truth: the API and the web app import the same
  schemas and types.

## 10. Errors

- Missing row: `throw new NotFoundError('Thing', id)`. A forbidden state transition answers
  409: add a `ConflictError` next to `NotFoundError` the first time you need it.
- `errorHandler` turns every error into `{ error, message, details? }` with the right status.
  Never build error responses by hand, and never wrap successful responses in
  `{ success, data }`: the HTTP status already says whether it worked.
- Let errors propagate to `errorHandler`: no `try`/`catch` in every handler. Catch only where
  you can recover or add context, never just to log and throw a generic error (that loses the
  status code).

## 11. REST conventions

```
GET    /api/tasks          list
GET    /api/tasks/:id      one item (404 if missing)
POST   /api/tasks          create → 201 + the created item
PATCH  /api/tasks/:id      partial update → the updated item
DELETE /api/tasks/:id      delete → 204
```

- Filters and paging go in the query string, validated by a `querystring` schema:
  `GET /api/tasks?done=true&limit=20&offset=0`.
- A paginated list returns `{ items, total }`. A list without paging returns the plain array.
- Prefer `async`/`await` over `.then` chains.

## 12. Database (Drizzle)

- Data access lives in `<feature>.repository.ts`. Routes never touch `db` directly.
- Select only the columns you need on large tables. No N+1: join or use `inArray` instead of
  querying inside a loop.
- After editing `src/db/schema.ts`, run `bun run db:generate` and check the generated SQL.

# Web (`apps/web`)

## 13. Where state lives

| Kind of state                                      | Where                                       |
| -------------------------------------------------- | ------------------------------------------- |
| Data from the API                                  | TanStack Query hooks in `<feature>.api.ts`  |
| Client state that survives a reload (filter, sort) | Zustand + `persist` in `<feature>.store.ts` |
| A lifecycle or multi-step flow (wizard, checkout)  | A state machine (rule 1)                    |
| Local UI state (input text, open/closed)           | `useState` in the component                 |

- Never copy query data into `useState` or a store. Derive from it while rendering
  (`tasks.data.filter(...)`).
- A persisted store has a stable storage key (`{ name: 'tasks-ui' }`). Pattern: `tasks.store.ts`.

## 14. Data fetching: TanStack Query only

- Components get data only through the hooks in `<feature>.api.ts` (pattern: `tasks.api.ts`).
  Never `useEffect` + `fetch`, and never a hand-written `useQuery` / `DataLoader`: they miss
  caching, retries, cancellation and race handling.
- Every mutation invalidates the list query.
- Every parameter goes in the query key: `['notes', { q, page }]`. A query that waits for
  another uses `enabled: Boolean(userId)`. Keep the old page on screen while the next one loads
  with `placeholderData: keepPreviousData`.
- **Search as you type**: debounce the input, then query with the debounced value.

```ts
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

const SEARCH_DEBOUNCE_MS = 300;
const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS);
const results = useNoteSearch(debouncedQuery); // queryKey: ['notes', { q: debouncedQuery }]
```

## 15. UI: Radix

- Components come only from `@radix-ui/themes`, icons only from `@radix-ui/react-icons`. No
  Tailwind, no other UI library. Docs: https://www.radix-ui.com/themes/docs
- Lay out with `Flex`, `Grid`, `Box`, `Container`, `Section` and their props (`gap`, `p`, `mt`
  … on the 1–9 space scale). Inline `style` only for one-offs that have no prop.
- Never hand-build what Radix provides (tabs, dialogs, dropdowns, tooltips, popovers): Radix
  already handles keyboard, focus and ARIA. Write your own compound component (context +
  `useXContext()` that throws outside its provider) only when Radix has nothing similar.
- Theme tokens (accent, gray, radius, scaling) live in `<Theme>` in `src/main.tsx`, in sync with
  the Figma Radix kit (`/mockup`).
- **Views.** When a component shows one of several views (loading, error, empty, list), pick it
  with early returns in a small sub-component (see `TaskListContent` in `TaskList.tsx`).
  Inline, use `{isX && <X />}` or one ternary.

## 16. Forms

Controlled inputs, validated with the **same Zod schema the API uses**, never with hand-written
`if`s:

```tsx
const parsed = CreateNoteSchema.safeParse(values);
if (!parsed.success) {
  setErrors(
    parsed.error.issues.reduce<Record<string, string>>((acc, issue) => {
      acc[String(issue.path[0])] ??= issue.message; // first message per field
      return acc;
    }, {}),
  );
  return;
}
setErrors({});
createNote.mutate(parsed.data, { onSuccess: () => setValues(EMPTY_NOTE) });
```

- Update one field with spread: `setValues((v) => ({ ...v, title: e.target.value }))`.
- Show a field error under its input with `<Text color="red" size="2">`.
- The submit `Button` shows `loading` while `mutation.isPending` is true.

## 17. Errors (web)

- `request()` in `src/lib/api.ts` throws an `ApiError` that keeps `status` and `body`. Show a
  failed query or mutation in a red `Callout` with `role="alert"` (see `ErrorCallout`).
- The root `ErrorBoundary` (`src/components/ErrorBoundary.tsx`, mounted in `main.tsx`) catches
  crashes while rendering. Wrap a risky subtree in its own `<ErrorBoundary>` so one failing
  widget doesn't hide the whole page.

## 18. Performance (only once it's needed)

- `useMemo` for expensive derived data, with a copying sort:
  `useMemo(() => tasks.toSorted(byDate), [tasks])` (rule 3).
- `useCallback` / `React.memo` only for a heavy child that re-renders for no reason.
- `lazy()` + `<Suspense fallback={<Spinner />}>` for a heavy screen or component.
- Lists of thousands of rows: `@tanstack/react-virtual`. It isn't installed, so ask first.

## 19. Accessibility and animation

- Every control has an accessible name (a label or `aria-label`): tests find them by role and
  label.
- Radix `Dialog` already traps focus and puts it back on close. Don't manage focus by hand.
- Custom keyboard handling uses a lookup object (rule 2):

```ts
const KEY_ACTIONS: Record<string, () => void> = {
  ArrowDown: selectNext,
  ArrowUp: selectPrevious,
  Escape: close,
};

function handleKeyDown(event: React.KeyboardEvent) {
  const action = KEY_ACTIONS[event.key];
  if (!action) return;
  event.preventDefault();
  action();
}
```

- Animation: Radix components already animate. For anything else, use a CSS `transition`.
  Framer Motion isn't installed, so ask first.

# Tests

## 20. Tests

- Vitest, next to the code: `foo.ts` → `foo.test.ts`. Import `describe`/`it`/`expect`/`vi` from
  `vitest` explicitly (no globals).
- One behaviour per `it`, named as a sentence: `it('returns 404 when the task does not exist')`.
  Arrange, act, assert, separated by blank lines. `it.each` for tables of inputs.
- Cover the unhappy paths: 400, 404, 409, empty state, API error state, and the boundaries (min
  and max length, zero, duplicates).
- **API** (patterns: `tasks.routes.test.ts`, and `apps/api/src/app.test.ts` for error handling): `buildApp({ db: await createDb(':memory:') })` in
  `beforeEach`, `app.inject()` for requests, `app.close()` in `afterEach`. Fresh DB per test,
  no ports, no repository mocks.
- **Web** (pattern: `TaskList.test.tsx`): `renderWithClient()` + `mockFetch()` from
  `src/test/render.tsx`. Query by role or label, interact with the returned `user`, await with
  `findBy*`. Radix roles: Checkbox → `checkbox`, SegmentedControl and RadioGroup items →
  `radio`, Select trigger → `combobox`. jsdom polyfills for Radix are in `src/test/setup.ts`.
- **Zustand**: reset the store in `beforeEach` with
  `useXStore.setState(useXStore.getInitialState())`. `localStorage` is cleared after each test,
  so assert persistence by reading the store's key.
- **State machines**: one `it.each` row per allowed transition and one per forbidden one.
- Never weaken, skip or delete a test to go green.
