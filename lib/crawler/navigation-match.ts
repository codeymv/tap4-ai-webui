import type { D1DatabaseClient } from '../../db/d1';
import { normalizeUrl } from './normalize';

// The revision protects the scan against changes made by any catalog writer.
export default async function findNavigationMatch(db: D1DatabaseClient, canonicalUrl: string) {
  const revision = await db
    .prepare('SELECT revision FROM navigation_revision WHERE id = 1')
    .first<{ revision: number }>();
  if (!revision) throw new Error('navigation_revision_missing');
  let lastId = 0;
  const matches: string[] = [];
  for (;;) {
    // D1 limits result sizes; keyset pagination also handles deletions safely.
    // eslint-disable-next-line no-await-in-loop
    const page = await db
      .prepare('SELECT id, name, url FROM web_navigation WHERE id > ? ORDER BY id LIMIT 500')
      .bind(lastId)
      .all<{ id: number; name: string; url: string | null }>();
    page.results.forEach((row) => {
      if (!row.url) return;
      try {
        if (normalizeUrl(row.url) === canonicalUrl) matches.push(row.name);
      } catch {
        // Unparseable legacy values are not equivalent HTTP URLs.
      }
    });
    if (page.results.length) lastId = page.results[page.results.length - 1].id;
    if (page.results.length < 500) break;
  }
  if (matches.length > 1) throw new Error('ambiguous_navigation_url');
  return { revision: revision.revision, name: matches[0] || null };
}
