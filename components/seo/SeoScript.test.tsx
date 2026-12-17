import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SeoScript from './SeoScript';

const config = vi.hoisted(() => ({ id: '' }));
vi.mock('@/lib/env', () => ({
  get GOOGLE_TRACKING_ID() {
    return config.id;
  },
}));
vi.mock('next/script', () => ({
  default: ({ strategy: _strategy, ...props }: React.ScriptHTMLAttributes<HTMLScriptElement> & { strategy?: string }) =>
    React.createElement('script', props),
}));

describe('Google Analytics', () => {
  beforeEach(() => {
    config.id = '';
  });

  it('omits scripts for missing or unsafe IDs', () => {
    expect(renderToStaticMarkup(<SeoScript />)).toBe('');
    config.id = "G-INVALID';alert(1)//";
    expect(renderToStaticMarkup(<SeoScript />)).toBe('');
  });

  it('uses a valid trimmed measurement ID in the tag and config', () => {
    config.id = ' G-C3S4BHQ40C ';
    const html = renderToStaticMarkup(<SeoScript />);
    expect(html).toContain('gtag/js?id=G-C3S4BHQ40C');
    expect(html).toContain("gtag('config', 'G-C3S4BHQ40C')");
    expect(html).not.toContain('undefined');
  });
});
