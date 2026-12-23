import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ClarityScript from './ClarityScript';

const config = vi.hoisted(() => ({ id: '' }));
vi.mock('@/lib/env', () => ({
  get CLARITY_PROJECT_ID() {
    return config.id;
  },
}));

describe('ClarityScript', () => {
  beforeEach(() => {
    config.id = '';
  });

  it('renders the Clarity tag with the default project ID', () => {
    const html = renderToStaticMarkup(<ClarityScript />);
    expect(html).toContain('<script type="text/javascript">');
    expect(html).toContain('https://www.clarity.ms/tag/"+i');
    expect(html).toContain('"clarity", "script", "zxidev2upb"');
  });

  it('uses a trimmed custom project ID when configured', () => {
    config.id = ' abc123xyz9 ';
    expect(renderToStaticMarkup(<ClarityScript />)).toContain('"clarity", "script", "abc123xyz9"');
  });

  it('omits the script for an unsafe project ID', () => {
    config.id = 'abc";alert(1)//';
    expect(renderToStaticMarkup(<ClarityScript />)).toBe('');
  });
});
