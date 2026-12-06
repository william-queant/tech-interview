import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import * as schema from './schema';

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

/**
 * Opens a SQLite database and applies pending migrations.
 * Use `':memory:'` for a throwaway database (tests).
 */
export async function createDb(url: string) {
  const client = createClient({ url });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db;
}

export type Db = Awaited<ReturnType<typeof createDb>>;
