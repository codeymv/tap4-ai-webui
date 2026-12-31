import { afterEach, describe, expect, it } from 'vitest';

import {
  AnalyticsTarget,
  buildPayload,
  calculateScrollPercent,
  classifyClick,
  classifyDestination,
  createScrollEmitter,
  createTracker,
  getUnseenThresholds,
  normalizePath,
  trackEvent,
} from './track';

type QueueCall = unknown[];

function createQueueTarget() {
  const gtagQueue: QueueCall[] = [];
  const clarityQueue: QueueCall[] = [];
  const target: AnalyticsTarget = {
    gtag: (...args) => {
      gtagQueue.push(args);
    },
    clarity: (...args) => {
      clarityQueue.push(args);
    },
  };
  return { target, gtagQueue, clarityQueue };
}

const baseClick = {
  origin: 'https://getaitools.app',
  sourcePath: '/ai/tryh3-com?ref=home#overview',
};

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe('normalizePath', () => {
  it('removes query strings, hashes and trailing slashes', () => {
    expect(normalizePath('/ai/tryh3-com?keyword=private&q=secret#faq')).toBe('/ai/tryh3-com');
    expect(normalizePath('/explore/page/2/?sort=top')).toBe('/explore/page/2');
    expect(normalizePath('/')).toBe('/');
  });

  it('rejects external, protocol-relative and non-http URLs', () => {
    expect(normalizePath('https://other.example/ai/x', baseClick.origin)).toBeNull();
    expect(normalizePath('//other.example/ai/x', baseClick.origin)).toBeNull();
    expect(normalizePath('mailto:test@example.com', baseClick.origin)).toBeNull();
    expect(normalizePath(['java', 'script:alert(1)'].join(''), baseClick.origin)).toBeNull();
  });
});

describe('classifyDestination', () => {
  it.each([
    ['/ai/tryh3-com', 'ai_detail'],
    ['/category/audio', 'category'],
    ['/query/chat', 'search'],
    ['/best/image', 'best'],
    ['/explore/page/2', 'explore'],
    ['/privacy-policy', 'other'],
  ])('maps %s to %s', (path, expected) => {
    expect(classifyDestination(path)).toBe(expected);
  });
});

describe('classifyClick', () => {
  it('classifies same-origin links with normalized URLs and location', () => {
    expect(
      classifyClick({
        ...baseClick,
        href: '/category/audio?sort=top#list',
        analyticsLocation: 'card',
      }),
    ).toEqual({
      name: 'internal_link_click',
      params: {
        link_url: '/category/audio',
        link_location: 'card',
        destination_type: 'category',
        source_path: '/ai/tryh3-com',
      },
    });
  });

  it('classifies external links and anchors separately', () => {
    expect(classifyClick({ ...baseClick, href: 'https://example.org/tool' })).toEqual({
      name: 'outbound_visit',
      params: { destination_domain: 'example.org', source_path: '/ai/tryh3-com' },
    });
    expect(classifyClick({ ...baseClick, href: '#faq' })).toEqual({
      name: 'anchor_click',
      params: { anchor_id: 'faq', page_path: '/ai/tryh3-com' },
    });
    expect(classifyClick({ ...baseClick, href: 'mailto:hello@example.com' })).toBeNull();
  });

  it('routes pagination and catalog controls without double counting internal clicks', () => {
    expect(
      classifyClick({
        ...baseClick,
        href: '/explore/page/3?sort=top',
        analyticsType: 'pagination',
        targetPage: '3',
        currentPage: '2',
      }),
    ).toEqual({
      name: 'pagination_click',
      params: { target_page: '3', current_page: '2', route: '/explore/page/3' },
    });

    expect(
      classifyClick({
        ...baseClick,
        href: '/explore?sort=top',
        analyticsType: 'catalog_control',
        controlType: 'sort',
        controlValue: 'top',
      }),
    ).toEqual({
      name: 'catalog_control_click',
      params: { control_type: 'sort', value: 'top', source_path: '/ai/tryh3-com' },
    });
  });
});

describe('buildPayload', () => {
  it('strips URL suffixes, enforces length limits and omits empty values', () => {
    expect(
      buildPayload({
        page_path: '/query/secret?q=personal',
        long_value: 'x'.repeat(150),
        empty: undefined,
        count: 42,
      }),
    ).toEqual({
      page_path: '/query/secret',
      long_value: 'x'.repeat(100),
      count: 42,
    });
  });
});

describe('scroll depth', () => {
  it('calculates percent from scroll geometry', () => {
    expect(calculateScrollPercent(0, 800, 2000)).toBe(0);
    expect(calculateScrollPercent(600, 800, 2000)).toBe(50);
    expect(calculateScrollPercent(5000, 800, 2000)).toBe(100);
    expect(calculateScrollPercent(0, 800, 800)).toBe(0);
  });

  it('emits each threshold once per session across repeated crossings', () => {
    const { target, gtagQueue, clarityQueue } = createQueueTarget();
    const seen = new Set<number>();
    const emitScroll = createScrollEmitter({
      target,
      seen,
      getPercent: () => 25,
      getPagePath: () => '/ai/tryh3-com',
    });

    emitScroll();
    expect(Array.from(seen)).toEqual([25]);
    expect(gtagQueue).toHaveLength(1);
    expect(clarityQueue).toEqual([['event', 'scroll_depth']]);

    seen.add(50);
    emitScroll();
    expect(gtagQueue).toHaveLength(1);

    expect(getUnseenThresholds(95, new Set([25, 50]))).toEqual([75, 90]);
    expect(getUnseenThresholds(95, new Set([25, 50, 75, 90]))).toEqual([]);
  });
});

describe('trackEvent', () => {
  it('does nothing during SSR or when analytics globals are absent', () => {
    expect(() => trackEvent('internal_link_click', { link_url: '/ai/x' })).not.toThrow();

    (globalThis as { window?: unknown }).window = { location: { origin: 'https://getaitools.app' } };
    expect(() => trackEvent('internal_link_click', { link_url: '/ai/x' })).not.toThrow();
  });

  it('dispatches to gtag and clarity through global window', () => {
    const { target, gtagQueue, clarityQueue } = createQueueTarget();
    (globalThis as { window?: unknown }).window = target;

    trackEvent('page_view', { page_path: '/ai/tryh3-com?secret=1', page_title: 'TryH3' });

    expect(gtagQueue).toEqual([['event', 'page_view', { page_path: '/ai/tryh3-com', page_title: 'TryH3' }]]);
    expect(clarityQueue).toEqual([['event', 'page_view']]);
  });

  it('ignores failures thrown by analytics scripts', () => {
    const target: AnalyticsTarget = {
      gtag: () => {
        throw new Error('gtag unavailable');
      },
    };
    expect(() => createTracker(target).emit('page_view', { page_path: '/' })).not.toThrow();
  });
});
