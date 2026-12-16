import 'server-only';

import getDatabase from './d1';
import type { NavigationCategory, WebNavigation } from './types';

export type ToolOrder = 'collection_time_desc' | 'rating_desc' | 'id_asc' | 'id_desc';

export type CategoryWithCount = NavigationCategory & {
  tool_count: number;
};

type ToolListOptions = {
  category?: string;
  excludeId?: number;
  limit?: number;
  offset?: number;
  order?: ToolOrder;
  searchDetail?: string;
  tag?: string;
};

function normalizeTagKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\u00c0-\uffff]+/g, '');
}

function appendTagCondition(conditions: string[], values: unknown[], tag: string) {
  const normalized = tag
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/[\\%_]/g, '\\$&');
  conditions.push("(',' || REPLACE(LOWER(COALESCE(tag_name, '')), ' ', '') || ',') LIKE ? ESCAPE '\\'");
  values.push(`%,${normalized},%`);
}

export async function listCategories(): Promise<NavigationCategory[]> {
  const { results } = await getDatabase()
    .prepare('SELECT * FROM navigation_category WHERE del_flag = 0 ORDER BY sort ASC, id ASC')
    .all<NavigationCategory>();
  return results;
}

export async function listCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  const { results } = await getDatabase()
    .prepare(
      `SELECT c.*, COALESCE(t.tool_count, 0) AS tool_count
       FROM navigation_category c
       LEFT JOIN (
         SELECT category_name, COUNT(*) AS tool_count
         FROM web_navigation
         GROUP BY category_name
       ) t ON t.category_name = c.name
       WHERE c.del_flag = 0
       ORDER BY c.sort ASC, c.id ASC`,
    )
    .all<CategoryWithCount>();
  return results.map((row) => ({ ...row, tool_count: Number(row.tool_count || 0) }));
}

export async function getCategory(name: string): Promise<NavigationCategory | null> {
  return getDatabase()
    .prepare('SELECT * FROM navigation_category WHERE name = ? AND del_flag = 0 LIMIT 1')
    .bind(name)
    .first<NavigationCategory>();
}

export async function countTools(category?: string, tag?: string): Promise<number> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (category) {
    conditions.push('category_name = ?');
    values.push(category);
  }
  if (tag) appendTagCondition(conditions, values, tag);

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  const statement = getDatabase().prepare(`SELECT COUNT(*) AS count FROM web_navigation${where}`);
  const row = await (values.length ? statement.bind(...values) : statement).first<{ count: number }>();
  return Number(row?.count || 0);
}

export async function listTools(options: ToolListOptions = {}): Promise<WebNavigation[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (options.category) {
    conditions.push('category_name = ?');
    values.push(options.category);
  }
  if (options.excludeId !== undefined) {
    conditions.push('id != ?');
    values.push(options.excludeId);
  }
  if (options.searchDetail !== undefined) {
    conditions.push("LOWER(COALESCE(detail, '')) LIKE LOWER(?) ESCAPE '\\'");
    values.push(`%${options.searchDetail.replace(/[\\%_]/g, '\\$&')}%`);
  }
  if (options.tag) appendTagCondition(conditions, values, options.tag);
  const orders: Record<ToolOrder, string> = {
    collection_time_desc: 'collection_time DESC, id DESC',
    rating_desc: 'COALESCE(star_rating, 0) DESC, collection_time DESC, id DESC',
    id_asc: 'id ASC',
    id_desc: 'id DESC',
  };
  let query = `SELECT * FROM web_navigation${conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''}`;
  query += ` ORDER BY ${orders[options.order || 'id_desc']}`;
  if (options.limit !== undefined) {
    query += ' LIMIT ? OFFSET ?';
    values.push(Math.max(0, options.limit), Math.max(0, options.offset || 0));
  }
  const statement = getDatabase().prepare(query);
  const { results } = await (values.length ? statement.bind(...values) : statement).all<WebNavigation>();
  return results;
}

export async function listCategoryTags(
  category: string,
  excludeLabels: string[] = [],
): Promise<{ name: string; count: number }[]> {
  const { results } = await getDatabase()
    .prepare("SELECT tag_name FROM web_navigation WHERE category_name = ? AND tag_name IS NOT NULL AND tag_name != ''")
    .bind(category)
    .all<Pick<WebNavigation, 'tag_name'>>();
  const excluded = new Set(excludeLabels.map(normalizeTagKey).filter(Boolean));
  excluded.add(normalizeTagKey(category));

  const counts = new Map<string, { name: string; count: number }>();
  results.forEach((row) => {
    const seen = new Set<string>();
    (row.tag_name || '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .forEach((tag) => {
        const key = normalizeTagKey(tag);
        if (!key || excluded.has(key) || seen.has(key)) return;
        seen.add(key);
        const current = counts.get(key);
        if (current) current.count += 1;
        else counts.set(key, { name: tag, count: 1 });
      });
  });

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 24);
}

export async function getToolByName(name: string): Promise<WebNavigation | null> {
  return getDatabase().prepare('SELECT * FROM web_navigation WHERE name = ? LIMIT 1').bind(name).first<WebNavigation>();
}

export async function getLatestCollectionTimes(): Promise<{
  overall: string | null;
  byCategory: Record<string, string>;
}> {
  const { results } = await getDatabase()
    .prepare(
      `SELECT category_name, MAX(collection_time) AS latest
       FROM web_navigation
       WHERE collection_time IS NOT NULL AND collection_time != ''
       GROUP BY category_name`,
    )
    .all<{ category_name: string; latest: string }>();
  const byCategory: Record<string, string> = {};
  let overall: string | null = null;
  results.forEach((row) => {
    if (!row.latest) return;
    byCategory[row.category_name] = row.latest;
    if (!overall || new Date(row.latest).getTime() > new Date(overall).getTime()) {
      overall = row.latest;
    }
  });
  return { overall, byCategory };
}

export async function listSitemapTools(offset: number, limit: number) {
  const { results } = await getDatabase()
    .prepare('SELECT name, collection_time FROM web_navigation ORDER BY id ASC LIMIT ? OFFSET ?')
    .bind(limit, offset)
    .all<Pick<WebNavigation, 'collection_time' | 'name'>>();
  return results;
}

export async function createSubmission(input: { email: string; name: string; url: string }) {
  const database = getDatabase();
  const existing = await database
    .prepare('SELECT 1 AS found FROM web_navigation WHERE url = ? LIMIT 1')
    .bind(input.url)
    .first<{ found: number }>();
  if (existing) return false;
  await database
    .prepare('INSERT INTO submit (email, name, url) VALUES (?, ?, ?)')
    .bind(input.email, input.name, input.url)
    .run();
  return true;
}
