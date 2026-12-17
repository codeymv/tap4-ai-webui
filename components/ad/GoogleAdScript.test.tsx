import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import GoogleAdScript from './GoogleAdScript';

vi.mock('@/lib/env', () => ({ GOOGLE_ADSENSE_URL: '' }));
vi.mock('next/script', () => ({
  default: (props: React.ScriptHTMLAttributes<HTMLScriptElement>) => React.createElement('script', props),
}));

describe('GoogleAdScript', () => {
  it('uses the publisher authorized in ads.txt when no override is configured', () => {
    const publisher = readFileSync('public/ads.txt', 'utf8').match(/google\.com,\s*(pub-\d+),\s*DIRECT/i)?.[1];
    expect(publisher).toBeDefined();
    const html = renderToStaticMarkup(<GoogleAdScript />);
    expect(html).toContain(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${publisher}`);
    expect(html).toContain('crossorigin="anonymous"');
  });
});
