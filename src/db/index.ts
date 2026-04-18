import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

dotenv.config({ path: '.env.local' });

if (!process.env.NEON_DATABASE_URL) {
  throw new Error('Missing NEON_DATABASE_URL');
}

const globalForDb = globalThis as typeof globalThis & {
  __neonPool?: Pool;
};

const pool =
  globalForDb.__neonPool ??
  new Pool({
    connectionString: process.env.NEON_DATABASE_URL,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__neonPool = pool;
}

export const db = drizzle(pool, { schema });
export { pool };
export * from './schema';
