import { type MetadataRoute } from 'next';

import { InfoPageSize } from './constants';
import { intentPages } from './intent-pages';
import { siteUrlFor } from './seo';
import toolPath from './tool-path';

export const EXPLORE_PAGE_SIZE = 12;
export const MAX_EXPLORE_SITEMAP_PAGES = 5;
export const MAX_CATEGORY_SITEMAP_PAGES = 2;

type Route = Omit<MetadataRoute.Sitemap[number], 'url'> & { path: string };
export type SitemapTool = { name: string; collection_time: string | null };
export type SitemapCategory = { name: string; tool_count: number };
export type SitemapSummary = {
  categories: SitemapCategory[];
  totalTools: number;
  latest: {
    overall: string | null;
    byCategory: Record<string, string>;
  };
};

function toDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function withDate<T extends Route>(route: T, date?: Date): T {
  return date ? { ...route, lastModified: date } : route;
}

/**
 * Builds the English canonical sitemap. Deep pagination is capped so crawl budget
 * goes to canonical and high-value pages; deep pages remain reachable via pagination links.
 */
export function buildSitemapRoutes(summary: SitemapSummary, tools: SitemapTool[]): MetadataRoute.Sitemap {
  const { categories: allCategories, latest, totalTools: toolCount } = summary;
  const categories = (allCategories || []).filter((category) => category.tool_count > 0);
  const latestOverall = toDate(latest?.overall);

  const routes: Route[] = [
    withDate({ path: '', changeFrequency: 'daily' as const, priority: 1 }, latestOverall),
    withDate({ path: '/category', changeFrequency: 'daily' as const, priority: 0.85 }, latestOverall),
    withDate({ path: '/explore', changeFrequency: 'daily' as const, priority: 0.9 }, latestOverall),
    { path: '/submit', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/startup', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/editorial-methodology', changeFrequency: 'monthly', priority: 0.5 },
    ...intentPages.map(({ slug, category }) =>
      withDate(
        {
          path: `/best/${slug}`,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        },
        toDate(latest?.byCategory?.[category]) || latestOverall,
      ),
    ),
  ];

  const explorePages = Math.min(Math.ceil((toolCount || 0) / EXPLORE_PAGE_SIZE), MAX_EXPLORE_SITEMAP_PAGES);
  for (let page = 2; page <= explorePages; page += 1) {
    routes.push(
      withDate({ path: `/explore/page/${page}`, changeFrequency: 'daily' as const, priority: 0.7 }, latestOverall),
    );
  }

  categories.forEach((category) => {
    const categoryLatest = toDate(latest?.byCategory?.[category.name]) || latestOverall;
    routes.push(
      withDate(
        { path: `/category/${category.name}`, changeFrequency: 'daily' as const, priority: 0.8 },
        categoryLatest,
      ),
    );
    const categoryPages = Math.min(Math.ceil(category.tool_count / InfoPageSize), MAX_CATEGORY_SITEMAP_PAGES);
    for (let page = 2; page <= categoryPages; page += 1) {
      routes.push(
        withDate(
          {
            path: `/category/${category.name}/page/${page}`,
            changeFrequency: 'daily' as const,
            priority: 0.6,
          },
          categoryLatest,
        ),
      );
    }
  });

  tools.forEach((tool) =>
    routes.push(
      withDate(
        {
          path: toolPath(tool.name),
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        },
        toDate(tool.collection_time),
      ),
    ),
  );

  return routes.map(({ path, ...metadata }) => ({
    url: siteUrlFor(path),
    ...metadata,
  }));
}
