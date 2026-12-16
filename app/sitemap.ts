import { type MetadataRoute } from 'next';
import { countTools, getLatestCollectionTimes, listCategories, listSitemapTools } from '@/db/queries';
import { locales } from '@/i18n';

import { InfoPageSize } from '@/lib/constants';
import { intentPages } from '@/lib/intent-pages';
import { localizedUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const EXPLORE_PAGE_SIZE = 12;
const DATABASE_PAGE_SIZE = 1000;

type Route = Omit<MetadataRoute.Sitemap[number], 'url'> & { path: string };
type SitemapTool = { name: string; collection_time: string };

function toDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function withDate<T extends Route>(route: T, date?: Date): T {
  return date ? { ...route, lastModified: date } : route;
}

async function fetchAllTools(offset = 0): Promise<SitemapTool[]> {
  const data = await listSitemapTools(offset, DATABASE_PAGE_SIZE);
  if (!data.length) return [];
  if (data.length < DATABASE_PAGE_SIZE) return data as SitemapTool[];
  return [...(data as SitemapTool[]), ...(await fetchAllTools(offset + DATABASE_PAGE_SIZE))];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ overall, byCategory }, categories, toolCount] = await Promise.all([
    getLatestCollectionTimes(),
    listCategories(),
    countTools(),
  ]);
  const latestOverall = toDate(overall);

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
        toDate(byCategory[category]) || latestOverall,
      ),
    ),
  ];

  const explorePages = Math.ceil((toolCount || 0) / EXPLORE_PAGE_SIZE);
  for (let page = 2; page <= explorePages; page += 1) {
    routes.push(
      withDate({ path: `/explore/page/${page}`, changeFrequency: 'daily' as const, priority: 0.7 }, latestOverall),
    );
  }

  await Promise.all(
    (categories || []).map(async (category) => {
      const latest = toDate(byCategory[category.name]) || latestOverall;
      routes.push(
        withDate({ path: `/category/${category.name}`, changeFrequency: 'daily' as const, priority: 0.8 }, latest),
      );
      const count = await countTools(category.name);
      const pageCount = Math.ceil(count / InfoPageSize);
      for (let page = 2; page <= pageCount; page += 1) {
        routes.push(
          withDate(
            {
              path: `/category/${category.name}/page/${page}`,
              changeFrequency: 'daily' as const,
              priority: 0.6,
            },
            latest,
          ),
        );
      }
    }),
  );

  const tools = await fetchAllTools();
  tools.forEach((tool) =>
    routes.push(
      withDate(
        {
          path: `/ai/${encodeURIComponent(tool.name)}`,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        },
        toDate(tool.collection_time),
      ),
    ),
  );

  return routes.flatMap((route) =>
    locales.map((locale) => ({
      url: localizedUrl(locale, route.path),
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
  );
}
