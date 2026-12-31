import 'server-only';

import { unstable_cache } from 'next/cache';

import { CATALOG_CACHE_TAG } from '../lib/catalog-cache';
import getDatabase from './d1';
import type { NavigationCategory, WebNavigation } from './types';

export type ToolOrder = 'collection_time_desc' | 'rating_desc' | 'id_asc' | 'id_desc';

export type CategoryWithCount = NavigationCategory & {
  tool_count: number;
};

export type CatalogSummary = {
  categories: CategoryWithCount[];
  totalTools: number;
  latest: {
    overall: string | null;
    byCategory: Record<string, string>;
  };
};

type ToolListOptions = {
  category?: string;
  excludeCategory?: string;
  excludeId?: number;
  limit?: number;
  offset?: number;
  order?: ToolOrder;
  searchDetail?: string;
  tag?: string;
};

const CATALOG_SUMMARY_TTL_SECONDS = 1800;
const CATALOG_LIST_TTL_SECONDS = 600;
const CATALOG_COUNT_TTL_SECONDS = 300;
const CATALOG_TAGS_TTL_SECONDS = 600;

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

async function fetchCategories(): Promise<NavigationCategory[]> {
  const { results } = await getDatabase()
    .prepare('SELECT * FROM navigation_category WHERE del_flag = 0 ORDER BY sort ASC, id ASC')
    .all<NavigationCategory>();
  return results;
}

const cachedListCategories = unstable_cache(fetchCategories, ['catalog:list-categories'], {
  revalidate: CATALOG_SUMMARY_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function listCategories(): Promise<NavigationCategory[]> {
  return cachedListCategories();
}

async function fetchCatalogSummary(): Promise<CatalogSummary> {
  const database = getDatabase();
  const [categories, groups] = await Promise.all([
    fetchCategories(),
    database
      .prepare(
        `SELECT category_name,
                COUNT(*) AS tool_count,
                MAX(CASE WHEN collection_time IS NOT NULL AND collection_time != '' THEN collection_time END) AS latest
         FROM web_navigation
         GROUP BY category_name`,
      )
      .all<{ category_name: string | null; latest: string | null; tool_count: number }>(),
  ]);

  const counts = new Map<string, { count: number; latest: string | null }>();
  let totalTools = 0;
  let overall: string | null = null;
  groups.results.forEach((row) => {
    const count = Number(row.tool_count || 0);
    totalTools += count;
    if (row.category_name !== null) {
      counts.set(row.category_name, { count, latest: row.latest });
    }
    if (row.latest && (!overall || new Date(row.latest).getTime() > new Date(overall).getTime())) {
      overall = row.latest;
    }
  });

  const byCategory: Record<string, string> = {};
  const categoriesWithCounts = categories.map((category) => {
    const entry = counts.get(category.name);
    if (entry?.latest) byCategory[category.name] = entry.latest;
    return { ...category, tool_count: entry?.count ?? 0 };
  });

  return {
    categories: categoriesWithCounts,
    totalTools,
    latest: { overall, byCategory },
  };
}

const cachedCatalogSummary = unstable_cache(fetchCatalogSummary, ['catalog:summary'], {
  revalidate: CATALOG_SUMMARY_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function getCatalogSummary(): Promise<CatalogSummary> {
  return cachedCatalogSummary();
}

async function fetchCategory(name: string): Promise<NavigationCategory | null> {
  return getDatabase()
    .prepare('SELECT * FROM navigation_category WHERE name = ? AND del_flag = 0 LIMIT 1')
    .bind(name)
    .first<NavigationCategory>();
}

const cachedGetCategory = unstable_cache(fetchCategory, ['catalog:get-category'], {
  revalidate: CATALOG_SUMMARY_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function getCategory(name: string): Promise<NavigationCategory | null> {
  return cachedGetCategory(name);
}

async function fetchCountTools(category: string | null, tag: string | null): Promise<number> {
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

const cachedCountTools = unstable_cache(fetchCountTools, ['catalog:count-tools'], {
  revalidate: CATALOG_COUNT_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function countTools(category?: string, tag?: string): Promise<number> {
  return cachedCountTools(category ?? null, tag ?? null);
}

async function fetchListTools(options: ToolListOptions): Promise<WebNavigation[]> {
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
  if (options.excludeCategory) {
    conditions.push("COALESCE(category_name, '') != ?");
    values.push(options.excludeCategory);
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

const cachedListTools = unstable_cache(fetchListTools, ['catalog:list-tools'], {
  revalidate: CATALOG_LIST_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function listTools(options: ToolListOptions = {}): Promise<WebNavigation[]> {
  return cachedListTools(options);
}

async function fetchSearchCount(search: string): Promise<number> {
  const row = await getDatabase()
    .prepare("SELECT COUNT(*) AS count FROM web_navigation WHERE LOWER(COALESCE(detail, '')) LIKE LOWER(?) ESCAPE '\\'")
    .bind(`%${search.replace(/[\\%_]/g, '\\$&')}%`)
    .first<{ count: number }>();
  return Number(row?.count || 0);
}

const cachedSearchCount = unstable_cache(fetchSearchCount, ['catalog:search-count'], {
  revalidate: CATALOG_COUNT_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function countSearchTools(search: string): Promise<number> {
  return cachedSearchCount(search);
}

async function fetchCategoryTags(
  category: string,
  excludeLabels: string[],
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

const cachedListCategoryTags = unstable_cache(fetchCategoryTags, ['catalog:category-tags'], {
  revalidate: CATALOG_TAGS_TTL_SECONDS,
  tags: [CATALOG_CACHE_TAG],
});

export async function listCategoryTags(
  category: string,
  excludeLabels: string[] = [],
): Promise<{ name: string; count: number }[]> {
  return cachedListCategoryTags(category, excludeLabels);
}

export async function getToolByName(name: string): Promise<WebNavigation | null> {
  return getDatabase().prepare('SELECT * FROM web_navigation WHERE name = ? LIMIT 1').bind(name).first<WebNavigation>();
}

export async function listSitemapTools(offset: number, limit: number) {
  const { results } = await getDatabase()
    .prepare('SELECT name, collection_time FROM web_navigation ORDER BY id ASC LIMIT ? OFFSET ?')
    .bind(limit, offset)
    .all<Pick<WebNavigation, 'collection_time' | 'name'>>();
  return results;
}

export async function createSubmission(input: { email: string; name: string; url: string }, userId?: number) {
  const database = getDatabase();
  const existing = await database
    .prepare('SELECT 1 AS found FROM web_navigation WHERE url = ? LIMIT 1')
    .bind(input.url)
    .first<{ found: number }>();
  if (existing) return false;
  await database
    .prepare('INSERT INTO submit (email, name, url, user_id) VALUES (?, ?, ?, ?)')
    .bind(input.email, input.name, input.url, userId ?? null)
    .run();
  return true;
}
