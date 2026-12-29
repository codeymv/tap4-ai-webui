import type { CatalogSummary } from '@/db/queries';
import type { WebNavigation } from '@/db/types';

import { getCategoryLabel } from '@/lib/category-labels';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import toolPath from '@/lib/tool-path';

export type SubmitBrowseType = 'tool' | 'category' | 'intent';

export type SubmitBrowseItem = {
  href: string;
  position: number;
  title: string;
  type: SubmitBrowseType;
};

type PickSlot = {
  type: SubmitBrowseType;
  pool: string[];
  start: number;
  label: (href: string) => string;
};

function pickDistinct(slot: PickSlot, used: Set<string>): SubmitBrowseItem | null {
  for (let offset = 0; offset < slot.pool.length; offset += 1) {
    const href = slot.pool[(slot.start + offset) % slot.pool.length];
    if (!used.has(href)) {
      used.add(href);
      return {
        href,
        position: used.size,
        title: slot.label(href),
        type: slot.type,
      };
    }
  }
  return null;
}

export function buildSubmitBrowseItems(input: {
  categories: CatalogSummary['categories'];
  locale: string;
  rotation: number;
  tools: WebNavigation[];
}): SubmitBrowseItem[] {
  const { categories, locale, tools } = input;
  const step = Math.abs(Math.trunc(input.rotation));
  const toolMap = new Map<string, string>();
  tools
    .filter((tool) => Boolean(tool.name?.trim()))
    .forEach((tool) => toolMap.set(toolPath(tool.name), tool.title || tool.name));

  const populatedCategories = categories.filter((category) => category.tool_count > 0);
  const categorySource = populatedCategories.length ? populatedCategories : categories;
  const categoryMap = new Map<string, string>();
  categorySource
    .filter((category) => Boolean(category.name?.trim()))
    .forEach((category) =>
      categoryMap.set(
        `/category/${encodeURIComponent(category.name)}`,
        getCategoryLabel(category.name, category.title, locale),
      ),
    );

  const intentLocale = getIntentLocale(locale);
  const intentMap = new Map<string, string>();
  intentPages.forEach((page) => {
    if (categoryMap.has(`/category/${encodeURIComponent(page.category)}`)) {
      intentMap.set(`/best/${page.slug}`, page.labels[intentLocale] || page.labels.en);
    }
  });

  const toolHrefs = Array.from(toolMap.keys());
  const categoryHrefs = Array.from(categoryMap.keys());
  const intentHrefs = Array.from(intentMap.keys());
  if (!toolHrefs.length || !categoryHrefs.length || !intentHrefs.length) return [];

  const slots: PickSlot[] = [
    { type: 'tool', pool: toolHrefs, start: step % toolHrefs.length, label: (href) => toolMap.get(href) || '' },
    {
      type: 'category',
      pool: categoryHrefs,
      start: (step * 2) % categoryHrefs.length,
      label: (href) => categoryMap.get(href) || '',
    },
    { type: 'intent', pool: intentHrefs, start: step % intentHrefs.length, label: (href) => intentMap.get(href) || '' },
    {
      type: 'tool',
      pool: toolHrefs,
      start: (step + 1) % toolHrefs.length,
      label: (href) => toolMap.get(href) || '',
    },
    {
      type: 'category',
      pool: categoryHrefs,
      start: (step * 2 + 1) % categoryHrefs.length,
      label: (href) => categoryMap.get(href) || '',
    },
  ];

  const used = new Set<string>();
  const items: SubmitBrowseItem[] = [];
  slots.forEach((slot) => {
    const item = pickDistinct(slot, used);
    if (item) items.push(item);
  });
  return items.length === slots.length ? items : [];
}
