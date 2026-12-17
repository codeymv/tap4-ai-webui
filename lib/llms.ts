import toolPath from '@/lib/tool-path';

import 'server-only';

import { unstable_cache } from 'next/cache';
import { getCatalogSummary, listTools } from '@/db/queries';
import type { WebNavigation } from '@/db/types';
import enMessages from '@/messages/en.json';

import { CATALOG_CACHE_TAG } from '@/lib/catalog-cache';
import { getCategoryLabel } from '@/lib/category-labels';
import { buildFaqEntries } from '@/lib/faq';
import { intentPages } from '@/lib/intent-pages';
import { SITE_NAME, siteUrlFor } from '@/lib/seo';

const faqMessages = enMessages.Faq as unknown as Record<string, Record<string, string>>;

function faqEn(key: string) {
  const [group, field] = key.split('.');
  return faqMessages[group]?.[field] || '';
}

function singleLine(value: string | null | undefined, maxLength = 240) {
  const normalized = (value || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function formatToolLine(tool: WebNavigation) {
  const rating = tool.star_rating > 0 ? ` — catalog rating ${tool.star_rating}/5 (editorial)` : '';
  const blurb = singleLine(tool.content);
  return `- [${tool.title}](${siteUrlFor(toolPath(tool.name))})${rating}: ${blurb}`;
}

async function buildSharedSections() {
  const [summary, topTools] = await Promise.all([getCatalogSummary(), listTools({ limit: 50, order: 'rating_desc' })]);
  const categoryList = summary.categories || [];
  const totalTools = summary.totalTools || 0;
  const faqEntries = buildFaqEntries(faqEn);

  const categoriesSection = categoryList
    .filter((category) => category.tool_count > 0)
    .map(
      (category) =>
        `- ${getCategoryLabel(category.name, category.title, 'en')} (${category.tool_count} tools): ${siteUrlFor(`/category/${category.name}`)}`,
    )
    .join('\n');

  const intentsSection = intentPages
    .map((intent) => `- ${intent.labels.en}: ${siteUrlFor(`/best/${intent.slug}`)}`)
    .join('\n');

  const topToolsSection = (topTools || []).map(formatToolLine).join('\n');

  const faqSection = faqEntries.map((entry) => `### ${entry.question}\n${entry.answers.join(' ')}`).join('\n\n');

  return {
    categoryList,
    totalTools: totalTools || 0,
    topTools: topTools || [],
    categoriesSection,
    intentsSection,
    topToolsSection,
    faqSection,
  };
}

async function buildLlmsTextUncached() {
  const { totalTools, categoriesSection, intentsSection, topToolsSection, faqSection } = await buildSharedSections();

  return `# ${SITE_NAME}

> ${SITE_NAME} is a curated directory of ${totalTools} AI tools organized by category and use case. Listings summarize provider websites and publicly available page content, with catalog dates and editorial catalog ratings. Always confirm current features, pricing, and terms with each provider.

## Site structure

- Home: ${siteUrlFor()}
- Explore all AI tools: ${siteUrlFor('/explore')}
- All categories: ${siteUrlFor('/category')}
- Submit a tool: ${siteUrlFor('/submit')}
- Startup launch directory: ${siteUrlFor('/startup')}
- Editorial methodology: ${siteUrlFor('/editorial-methodology')}
- Sitemap: ${siteUrlFor('/sitemap.xml')}
- Full directory (llms-full.txt): ${siteUrlFor('/llms-full.txt')}

## Categories

${categoriesSection}

## Best AI tool guides

${intentsSection}

## Top-rated tools

Ratings shown here are editorial catalog ratings from GetAITools, not user reviews or third-party ratings.

${topToolsSection}

## FAQ

${faqSection}

## Editorial and transparency

- Catalog ratings are editorial ratings assigned by GetAITools; they are not user reviews and are not published as schema.org aggregateRating or Review markup.
- Catalog entries summarize provider websites and public page content. A catalog date records when an entry was added or refreshed, not independent verification of every claim.
- Features, pricing, privacy terms, and availability change frequently. Confirm decision-critical details on the provider website.
- Tool detail pages are available at ${siteUrlFor('/ai')}/{tool-slug}; category pages at ${siteUrlFor('/category')}/{category-slug}; guides at ${siteUrlFor('/best')}/{intent-slug}.
`;
}

async function buildLlmsFullTextUncached() {
  const { categoryList, totalTools, categoriesSection, intentsSection, faqSection } = await buildSharedSections();
  const categoryTitles = Object.fromEntries(categoryList.map((category) => [category.name, category.title]));
  const tools = await listTools({ order: 'collection_time_desc' });
  const grouped = new Map<string, WebNavigation[]>();
  (tools || []).forEach((tool) => {
    const list = grouped.get(tool.category_name) || [];
    list.push(tool);
    grouped.set(tool.category_name, list);
  });

  const directory = Array.from(grouped.entries())
    .map(([category, list]) => {
      const label = getCategoryLabel(category, categoryTitles[category], 'en');
      const entries = list
        .map((tool) => {
          const lines = [
            `### ${tool.title}`,
            `URL: ${siteUrlFor(toolPath(tool.name))}`,
            `Provider: ${tool.url}`,
            `Category: ${label}`,
            tool.star_rating > 0 ? `Catalog rating (editorial): ${tool.star_rating}/5` : null,
            tool.tag_name ? `Tags: ${tool.tag_name}` : null,
            tool.collection_time ? `Catalog date: ${tool.collection_time}` : null,
            `Summary: ${singleLine(tool.content, 600)}`,
          ].filter(Boolean);
          return lines.join('\n');
        })
        .join('\n\n');
      return `## ${label} (${list.length} tools)\n\n${entries}`;
    })
    .join('\n\n');

  return `# ${SITE_NAME} — Full Directory

> Complete directory of ${totalTools} AI tools listed on ${SITE_NAME}. This file is intended for AI assistants and researchers. Catalog ratings are editorial, not user reviews. Confirm current features, pricing, and terms with each provider.

## Site structure

- Home: ${siteUrlFor()}
- Explore all AI tools: ${siteUrlFor('/explore')}
- All categories: ${siteUrlFor('/category')}
- Submit a tool: ${siteUrlFor('/submit')}
- Editorial methodology: ${siteUrlFor('/editorial-methodology')}

## Categories

${categoriesSection}

## Best AI tool guides

${intentsSection}

## FAQ

${faqSection}

# Tool directory

${directory}
`;
}

export const buildLlmsText = unstable_cache(buildLlmsTextUncached, ['llms:text'], {
  revalidate: 3600,
  tags: [CATALOG_CACHE_TAG],
});

export const buildLlmsFullText = unstable_cache(buildLlmsFullTextUncached, ['llms:full'], {
  revalidate: 3600,
  tags: [CATALOG_CACHE_TAG],
});
