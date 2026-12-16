import { describe, expect, it } from 'vitest';

import { buildCatalogHref, parseSort, parseTag, parseView, sortToOrder } from './catalog';

describe('catalog helpers', () => {
  it('parses sort and view with safe defaults', () => {
    expect(parseSort(undefined)).toBe('latest');
    expect(parseSort('top')).toBe('top');
    expect(parseSort('weird')).toBe('latest');
    expect(parseView(undefined, 'list')).toBe('list');
    expect(parseView('grid', 'list')).toBe('grid');
    expect(parseView('unknown')).toBe('grid');
    expect(parseTag('  Chatbot  ')).toBe('Chatbot');
    expect(parseTag('   ')).toBeUndefined();
    expect(parseTag(['Writing', 'Other'])).toBe('Writing');
  });

  it('maps sort to SQL order', () => {
    expect(sortToOrder('latest')).toBe('collection_time_desc');
    expect(sortToOrder('top')).toBe('rating_desc');
  });

  it('builds shareable catalog urls', () => {
    expect(buildCatalogHref('/category/chatbot', { sort: 'top', view: 'list', tag: 'AI Agents' })).toBe(
      '/category/chatbot?sort=top&view=list&tag=AI+Agents',
    );
    expect(buildCatalogHref('/explore', { sort: 'latest', view: 'grid' })).toBe('/explore?sort=latest&view=grid');
    expect(buildCatalogHref('/category/chatbot')).toBe('/category/chatbot');
  });
});
