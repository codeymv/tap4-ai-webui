import React from 'react';
import messages from '@/messages/en.json';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { SubmitBrowseItem } from '@/lib/submit-browse';

import SubmitBrowseSteps from './SubmitBrowseSteps';

const items: SubmitBrowseItem[] = [
  { href: '/ai/ChatGPT', position: 1, title: 'ChatGPT', type: 'tool' },
  { href: '/category/text-writing', position: 2, title: 'Text writing', type: 'category' },
  { href: '/best/ai-writing-assistants', position: 3, title: 'AI writing assistants', type: 'intent' },
  { href: '/ai/Claude', position: 4, title: 'Claude', type: 'tool' },
  { href: '/category/image', position: 5, title: 'Images', type: 'category' },
];

function render(itemList: SubmitBrowseItem[]) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale='en' messages={messages} timeZone='UTC'>
      <SubmitBrowseSteps items={itemList} onProgressChange={() => {}} />
    </NextIntlClientProvider>,
  );
}

describe('SubmitBrowseSteps', () => {
  it('renders five new-tab links with progressbar semantics and no skip control', () => {
    const html = render(items);
    expect(html).toContain('Browse recommended pages (0/5)');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain('aria-valuemax="5"');
    expect(html.match(/target="_blank"/g)).toHaveLength(5);
    expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(5);
    expect(html).not.toContain('Skip');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('Ready to submit');
  });

  it('renders nothing when no recommendations are available', () => {
    expect(render([])).toBe('');
  });
});
