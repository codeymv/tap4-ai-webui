import 'server-only';

import { getCatalogSummary, listTools } from '@/db/queries';

import { buildSubmitBrowseItems } from '@/lib/submit-browse';

let requestCount = 0;

export default async function loadSubmitBrowseItems(locale: string) {
  const rotation = requestCount;
  requestCount += 1;
  const [summary, tools] = await Promise.all([
    getCatalogSummary(),
    listTools({ limit: 2, offset: (rotation * 2) % 20, order: 'rating_desc' }),
  ]);
  return buildSubmitBrowseItems({ categories: summary.categories, locale, rotation, tools });
}
