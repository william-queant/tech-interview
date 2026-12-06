import Fastify, { type FastifyServerOptions } from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import type { Db } from './db/client';
import { errorHandler } from './errors';
import { createTasksRepository } from './tasks/tasks.repository';
import { tasksRoutes } from './tasks/tasks.routes';

export interface AppOptions {
  db: Db;
  logger?: FastifyServerOptions['logger'];
}

/** Builds the app without listening, so tests can call `app.inject()`. */
export async function buildApp({ db, logger = false }: AppOptions) {
  const app = Fastify({ logger }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);

  await app.register(
    async (api) => {
      api.get('/health', () => ({ status: 'ok' }));
      await api.register(tasksRoutes, { repo: createTasksRepository(db) });
    },
    { prefix: '/api' },
  );

  return app;
}
