import { fileURLToPath } from 'node:url';
import { buildApp } from './app';
import { createDb } from './db/client';

// apps/api/dev.db, whatever directory the server is started from.
const defaultDbFile = fileURLToPath(new URL('../dev.db', import.meta.url)).replace(/\\/g, '/');

const port = Number(process.env.PORT ?? 3001);
const databaseUrl = process.env.DATABASE_URL ?? `file:${defaultDbFile}`;

const db = await createDb(databaseUrl);
const app = await buildApp({
  db,
  logger: {
    level: process.env.LOG_LEVEL ?? 'info',
    transport: {
      target: 'pino-pretty',
      options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
    },
  },
});

try {
  await app.listen({ port, host: '127.0.0.1' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
