import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildApp } from './app';
import { createDb } from './db/client';
import { NotFoundError } from './errors';

type App = Awaited<ReturnType<typeof buildApp>>;

describe('app', () => {
  let app: App;

  beforeEach(async () => {
    app = await buildApp({ db: await createDb(':memory:') });

    // Throwaway routes that exercise the shared error handling.
    app.post(
      '/test/validated',
      { schema: { body: z.object({ name: z.string().min(1) }) } },
      () => ({
        ok: true,
      }),
    );
    app.get('/test/missing', () => {
      throw new NotFoundError('Thing', 42);
    });
    app.get('/test/crash', () => {
      throw new Error('secret details');
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('answers 400 with the shared error shape when a body fails its schema', async () => {
    const res = await app.inject({ method: 'POST', url: '/test/validated', payload: { name: '' } });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({
      error: 'Bad Request',
      message: "Request doesn't match the schema",
      details: expect.any(Array),
    });
  });

  it('answers 404 when a handler throws NotFoundError', async () => {
    const res = await app.inject({ method: 'GET', url: '/test/missing' });

    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'Not Found', message: 'Thing 42 not found' });
  });

  it('answers 500 without leaking the error message', async () => {
    const res = await app.inject({ method: 'GET', url: '/test/crash' });

    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: 'Internal Server Error', message: 'Something went wrong' });
  });
});
