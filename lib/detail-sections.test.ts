import { describe, expect, it } from 'vitest';

import { classifyDetailHeading, parseDetailSections } from './detail-sections';

describe('parseDetailSections', () => {
  it('splits structured markdown into sections and groups nested FAQ questions', () => {
    const sections = parseDetailSections(`### Overview

A helpful tool.

### Key Features

- Fast
- Private

### Use Cases

Teams that need speed.

### Frequently Asked Questions

#### What is Example?

It is an example.

#### Is it free?

There is a free plan.

### Pricing

Free and paid plans.`);

    expect(sections.map((section) => section.key)).toEqual(['overview', 'features', 'useCases', 'pricing', 'faq']);
    expect(sections[0].markdown).toBe('A helpful tool.');
    expect(sections[1].markdown).toContain('- Fast');
    expect(sections[4].markdown).toContain('#### What is Example?');
  });

  it('handles plain markdown with only a title', () => {
    const sections = parseDetailSections('# ChatGPT\n\nChatGPT is an assistant.');
    expect(sections).toEqual([{ key: 'overview', markdown: 'ChatGPT is an assistant.' }]);
  });

  it('handles chinese headings and top-level question headings', () => {
    const sections = parseDetailSections(`### 概览

这是简介。

### 核心功能

- 功能一

### 如何使用

打开网站。

### 常见问题

免费吗？`);
    expect(sections.map((section) => section.key)).toEqual(['overview', 'features', 'howTo', 'faq']);
  });

  it('classifies headings into expected groups', () => {
    expect(classifyDetailHeading('Key Capabilities')).toBe('features');
    expect(classifyDetailHeading('How It Works')).toBe('howTo');
    expect(classifyDetailHeading('Pricing Plans')).toBe('pricing');
    expect(classifyDetailHeading('Who is it for?')).toBe('useCases');
    expect(classifyDetailHeading('Can I use it for free?')).toBe('faq');
    expect(classifyDetailHeading('What is Example')).toBe('overview');
  });
});
