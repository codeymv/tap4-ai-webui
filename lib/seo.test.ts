import { describe, expect, it } from 'vitest';

import { itemListJsonLd, safeJsonLd, siteUrlFor, socialMetadata, websiteJsonLd } from './seo';
import toolPath from './tool-path';

describe('English SEO', () => {
  it('keeps unprefixed paths in social and structured data without alternate locales', () => {
    const path = '/category/text-writing/page/2';
    const { openGraph } = socialMetadata({ path, title: 'Writing', description: 'Tools' });
    expect(new URL(openGraph.url).pathname).toBe(path);
    expect(openGraph.locale).toBe('en_US');
    expect(openGraph).not.toHaveProperty('alternateLocale');
    expect(websiteJsonLd('Tools')).toMatchObject({ inLanguage: 'en', url: siteUrlFor('/') });
  });

  it('encodes raw tool names once in links and JSON-LD', () => {
    const name = 'a.b 50%/#?';
    const path = '/ai/a.b%2050%25%2F%23%3F';
    expect(toolPath(name)).toBe(path);
    expect(itemListJsonLd([{ name, title: 'Example' }]).itemListElement[0].url).toBe(siteUrlFor(path));
  });

  it('escapes HTML-significant characters in JSON-LD', () => {
    expect(safeJsonLd({ name: '</script>' })).not.toContain('<');
  });
});
