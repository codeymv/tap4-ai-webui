import { type MetadataRoute } from 'next';
import { getCatalogSummary, listSitemapTools } from '@/db/queries';

import { buildSitemapRoutes, type SitemapTool } from '@/lib/sitemap-routes';

export const dynamic = 'force-dynamic';

const DATABASE_PAGE_SIZE = 1000;

async function fetchAllTools(offset = 0): Promise<SitemapTool[]> {
  const data = await listSitemapTools(offset, DATABASE_PAGE_SIZE);
  if (!data.length) return [];
  if (data.length < DATABASE_PAGE_SIZE) return data as SitemapTool[];
  return [...(data as SitemapTool[]), ...(await fetchAllTools(offset + DATABASE_PAGE_SIZE))];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [summary, tools] = await Promise.all([getCatalogSummary(), fetchAllTools()]);
  return buildSitemapRoutes(summary, tools);
}
