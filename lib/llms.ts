import 'server-only';

import { countTools, listCategoriesWithCounts, listTools } from '@/db/queries';
import type { WebNavigation } from '@/db/types';
import enMessages from '@/messages/en.json';

import { getCategoryLabel } from '@/lib/category-labels';
import { buildFaqEntries } from '@/lib/faq';
import { intentPages } from '@/lib/intent-pages';
import { localizedUrl, SITE_NAME } from '@/lib/seo';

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
  return `- [${tool.title}](${localizedUrl('en', `/ai/${encodeURIComponent(tool.name)}`)})${rating}: ${blurb}`;
}

async function buildSharedSections() {
  const [categories, totalTools, topTools] = await Promise.all([
    listCategoriesWithCounts(),
    countTools(),
    listTools({ limit: 50, order: 'rating_desc' }),
  ]);
  const categoryList = categories || [];
  const faqEntries = buildFaqEntries(faqEn);

  const categoriesSection = categoryList
    .filter((category) => category.tool_count > 0)
    .map(
      (category) =>
        `- ${getCategoryLabel(category.name, category.title, 'en')} (${category.tool_count} tools): ${localizedUrl('en', `/category/${category.name}`)}`,
    )
    .join('\n');

  const intentsSection = intentPages
    .map((intent) => `- ${intent.labels.en}: ${localizedUrl('en', `/best/${intent.slug}`)}`)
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

export async function buildLlmsText() {
  const { totalTools, categoriesSection, intentsSection, topToolsSection, faqSection } = await buildSharedSections();

  return `# ${SITE_NAME}

> ${SITE_NAME} is a curated directory of ${totalTools} AI tools organized by category and use case. Listings summarize provider websites and publicly available page content, with catalog dates and editorial catalog ratings. Always confirm current features, pricing, and terms with each provider.

## Site structure

- Home: ${localizedUrl('en')}
- Explore all AI tools: ${localizedUrl('en', '/explore')}
- All categories: ${localizedUrl('en', '/category')}
- Submit a tool: ${localizedUrl('en', '/submit')}
- Startup launch directory: ${localizedUrl('en', '/startup')}
- Editorial methodology: ${localizedUrl('en', '/editorial-methodology')}
- Sitemap: ${localizedUrl('en', '/sitemap.xml')}
- Full directory (llms-full.txt): ${localizedUrl('en', '/llms-full.txt')}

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
- Tool detail pages are available at ${localizedUrl('en', '/ai')}/{tool-slug}; category pages at ${localizedUrl('en', '/category')}/{category-slug}; guides at ${localizedUrl('en', '/best')}/{intent-slug}.
`;
}

export async function buildLlmsFullText() {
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
            `URL: ${localizedUrl('en', `/ai/${encodeURIComponent(tool.name)}`)}`,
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

- Home: ${localizedUrl('en')}
- Explore all AI tools: ${localizedUrl('en', '/explore')}
- All categories: ${localizedUrl('en', '/category')}
- Submit a tool: ${localizedUrl('en', '/submit')}
- Editorial methodology: ${localizedUrl('en', '/editorial-methodology')}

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
