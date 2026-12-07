import { CreateTaskSchema, TaskIdParamsSchema, TaskSchema, UpdateTaskSchema } from '@app/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { NotFoundError } from '../errors';
import type { TasksRepository } from './tasks.repository';

export const tasksRoutes: FastifyPluginAsyncZod<{ repo: TasksRepository }> = async (
  app,
  { repo },
) => {
  app.get('/tasks', { schema: { response: { 200: z.array(TaskSchema) } } }, () => repo.list());

  app.get(
    '/tasks/:id',
    { schema: { params: TaskIdParamsSchema, response: { 200: TaskSchema } } },
    async ({ params }) => {
      const task = await repo.findById(params.id);
      if (!task) throw new NotFoundError('Task', params.id);
      return task;
    },
  );

  app.post(
    '/tasks',
    { schema: { body: CreateTaskSchema, response: { 201: TaskSchema } } },
    async ({ body }, reply) => reply.code(201).send(await repo.create(body)),
  );

  app.patch(
    '/tasks/:id',
    {
      schema: { params: TaskIdParamsSchema, body: UpdateTaskSchema, response: { 200: TaskSchema } },
    },
    async ({ params, body }) => {
      const task = await repo.update(params.id, body);
      if (!task) throw new NotFoundError('Task', params.id);
      return task;
    },
  );

  app.delete(
    '/tasks/:id',
    { schema: { params: TaskIdParamsSchema } },
    async ({ params }, reply) => {
      if (!(await repo.remove(params.id))) throw new NotFoundError('Task', params.id);
      return reply.code(204).send();
    },
  );
};
