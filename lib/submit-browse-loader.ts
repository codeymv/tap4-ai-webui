import 'server-only';

import { getCatalogSummary, listTools } from '@/db/queries';

import { buildSubmitBrowseItems } from '@/lib/submit-browse';

const ROTATION_WINDOW_MS = 60_000;
const WITHIN_WINDOW_STEP = 7;
let requestCount = 0;

export default async function loadSubmitBrowseItems(locale: string) {
  const windowIndex = Math.floor(Date.now() / ROTATION_WINDOW_MS);
  const rotation = windowIndex + (requestCount % WITHIN_WINDOW_STEP);
  requestCount += 1;
  const [summary, tools] = await Promise.all([
    getCatalogSummary(),
    listTools({ limit: 2, offset: (rotation * 2) % 20, order: 'rating_desc' }),
  ]);
  return buildSubmitBrowseItems({ categories: summary.categories, locale, rotation, tools });
}
