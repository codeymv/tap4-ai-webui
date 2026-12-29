import type { CatalogSummary } from '@/db/queries';
import type { WebNavigation } from '@/db/types';
import { describe, expect, it } from 'vitest';

import { intentPages } from '@/lib/intent-pages';
import { buildSubmitBrowseItems } from '@/lib/submit-browse';
import { buildSubmitBrowsePayload } from '@/lib/submit-browse-events';

const tool = (name: string, title: string): WebNavigation => ({
  category_name: 'text-writing',
  collection_time: '2026-01-01',
  content: '',
  detail: '',
  id: 1,
  image_url: '',
  name,
  star_rating: 5,
  tag_name: '',
  thumbnail_url: '',
  title,
  url: `https://${name}.example.com`,
  website_data: '',
});

const category = (name: string, toolCount = 5): CatalogSummary['categories'][number] => ({
  create_by: null,
  create_time: '2026-01-01',
  del_flag: 0,
  id: 1,
  name,
  sort: 1,
  title: name,
  tool_count: toolCount,
});

const tools = [
  tool('ChatGPT', 'ChatGPT'),
  tool('Claude', 'Claude'),
  tool('Gemini', 'Gemini'),
  tool('Perplexity', 'Perplexity'),
];
const categories = [
  category('text-writing'),
  category('image'),
  category('video'),
  category('code-it'),
  category('empty-category', 0),
];

describe('buildSubmitBrowseItems', () => {
  it('builds five distinct real internal links in the expected mix', () => {
    const items = buildSubmitBrowseItems({ categories, locale: 'en', rotation: 0, tools });

    expect(items).toHaveLength(5);
    expect(items.map((item) => item.position)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(items.map((item) => item.href)).size).toBe(5);
    expect(items.filter((item) => item.type === 'tool')).toHaveLength(2);
    expect(items.filter((item) => item.type === 'category')).toHaveLength(2);
    expect(items.filter((item) => item.type === 'intent')).toHaveLength(1);
    expect(items.every((item) => item.title.length > 0)).toBe(true);
    expect(items[0].href).toBe('/ai/ChatGPT');
    expect(items[1].href).toBe('/category/text-writing');
    expect(intentPages.some((page) => `/best/${page.slug}` === items[2].href)).toBe(true);
    expect(items.some((item) => item.href === '/category/empty-category')).toBe(false);
  });

  it('rotates recommendations across requests', () => {
    const first = buildSubmitBrowseItems({ categories, locale: 'en', rotation: 0, tools });
    const second = buildSubmitBrowseItems({ categories, locale: 'en', rotation: 1, tools });
    const third = buildSubmitBrowseItems({ categories, locale: 'en', rotation: 2, tools });

    expect(first.map((item) => item.href)).not.toEqual(second.map((item) => item.href));
    expect(second.map((item) => item.href)).not.toEqual(third.map((item) => item.href));
  });

  it('returns no items when sources cannot fill five real pages', () => {
    expect(
      buildSubmitBrowseItems({ categories: [category('text-writing')], locale: 'en', rotation: 0, tools: [] }),
    ).toEqual([]);
    expect(
      buildSubmitBrowseItems({ categories: [], locale: 'en', rotation: 0, tools: [tool('ChatGPT', 'ChatGPT')] }),
    ).toEqual([]);
  });
});

describe('buildSubmitBrowsePayload', () => {
  it('normalizes string values and clamps keys and numbers', () => {
    expect(
      buildSubmitBrowsePayload({
        page_type: 'tool?ref=submit#top',
        position: Number.NaN,
        browse_count: 3,
        ['a'.repeat(60)]: 'v'.repeat(120),
      }),
    ).toEqual({
      page_type: 'tool',
      position: 0,
      browse_count: 3,
      ['a'.repeat(40)]: 'v'.repeat(100),
    });
  });
});
