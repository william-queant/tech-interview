import type { Task } from '@app/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { createDb } from '../db/client';

type App = Awaited<ReturnType<typeof buildApp>>;

describe('tasks routes', () => {
  let app: App;

  beforeEach(async () => {
    app = await buildApp({ db: await createDb(':memory:') });
  });

  afterEach(async () => {
    await app.close();
  });

  async function createTask(title = 'Write tests'): Promise<Task> {
    const res = await app.inject({ method: 'POST', url: '/api/tasks', payload: { title } });
    expect(res.statusCode).toBe(201);
    return res.json<Task>();
  }

  it('GET /api/health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('creates a task and lists it', async () => {
    const created = await createTask('  Buy milk  ');
    expect(created).toMatchObject({ title: 'Buy milk', done: false });
    expect(created.id).toBeTypeOf('number');

    const res = await app.inject({ method: 'GET', url: '/api/tasks' });
    expect(res.json()).toEqual([created]);
  });

  it('lists newest tasks first', async () => {
    await createTask('first');
    await createTask('second');
    const res = await app.inject({ method: 'GET', url: '/api/tasks' });
    expect(res.json<Task[]>().map((t) => t.title)).toEqual(['second', 'first']);
  });

  it('rejects an empty title with 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/tasks', payload: { title: '   ' } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: 'Bad Request' });
  });

  it('updates a task', async () => {
    const { id } = await createTask();
    const res = await app.inject({
      method: 'PATCH',
      url: `/api/tasks/${id}`,
      payload: { done: true },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id, done: true });
  });

  it('deletes a task', async () => {
    const { id } = await createTask();
    const res = await app.inject({ method: 'DELETE', url: `/api/tasks/${id}` });
    expect(res.statusCode).toBe(204);

    const get = await app.inject({ method: 'GET', url: `/api/tasks/${id}` });
    expect(get.statusCode).toBe(404);
  });

  it.each([
    ['GET', '/api/tasks/999'],
    ['PATCH', '/api/tasks/999'],
    ['DELETE', '/api/tasks/999'],
  ] as const)('%s %s returns 404 for an unknown task', async (method, url) => {
    const res = await app.inject({ method, url, payload: method === 'PATCH' ? {} : undefined });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'Not Found', message: 'Task 999 not found' });
  });

  it('rejects a non-numeric id with 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/tasks/abc' });
    expect(res.statusCode).toBe(400);
  });
});
