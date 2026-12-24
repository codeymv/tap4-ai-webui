import 'server-only';

// Provided by the OpenNext Cloudflare build toolchain.
// eslint-disable-next-line import/no-extraneous-dependencies
import { getCloudflareContext } from '@opennextjs/cloudflare';

export type D1DatabaseClient = Pick<D1Database, 'batch' | 'prepare'>;

declare global {
  interface CloudflareEnv {
    AUTH_SECRET?: string;
    CRON_SECRET?: string;
    CRAWLER_WORKER_KEY?: string;
    DB: D1Database;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    NEXT_PUBLIC_SITE_URL?: string;
  }
}

export default function getDatabase(): D1DatabaseClient {
  const database = getCloudflareContext().env.DB;
  if (!database) throw new Error('Cloudflare D1 binding "DB" is required');
  return database;
}
