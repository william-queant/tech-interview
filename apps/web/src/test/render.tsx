import { Theme } from '@radix-ui/themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { vi } from 'vitest';

/**
 * Renders inside the Radix Theme with a fresh QueryClient (no retries).
 * Returns a userEvent instance as `user`.
 */
export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    user: userEvent.setup(),
    ...render(
      <Theme>
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </Theme>,
    ),
  };
}

type Route = (init: RequestInit | undefined) => { status?: number; body?: unknown };

/**
 * Stubs global fetch with a tiny router: `{ 'GET /api/tasks': () => ({ body: [] }) }`.
 * Unknown routes fail the test loudly.
 */
export function mockFetch(routes: Record<string, Route>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`;
    const route = routes[key];
    if (!route) throw new Error(`Unexpected request: ${key}`);
    const { status = 200, body } = route(init);
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
