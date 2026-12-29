export const SCROLL_THRESHOLDS = [25, 50, 75, 90] as const;
export const MAX_NAME_LENGTH = 40;
export const MAX_VALUE_LENGTH = 100;

const IGNORED_PREFIXES = ['mailto:', 'tel:', 'data:'];

type Gtag = (...args: unknown[]) => void;
type Clarity = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    clarity?: Clarity;
  }
}

export type AnalyticsTarget = {
  gtag?: Gtag;
  clarity?: Clarity;
};

export type AnalyticsParams = Record<string, string | number | undefined>;
export type DestinationType = 'ai_detail' | 'category' | 'search' | 'best' | 'explore' | 'other';

export type ClickTarget = {
  href: string;
  origin: string;
  sourcePath: string;
  analyticsType?: string;
  analyticsLocation?: string;
  controlType?: string;
  controlValue?: string;
  targetPage?: string;
  currentPage?: string;
  locationHint?: string;
};

export type AnalyticsEvent = {
  name: string;
  params: AnalyticsParams;
};

export function resolveHref(href: string, origin: string): URL | null {
  const value = href.trim();
  if (!value || IGNORED_PREFIXES.some((prefix) => value.toLowerCase().startsWith(prefix))) return null;
  try {
    const url = new URL(value, origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

export function normalizePath(raw: string, origin = 'https://getaitools.app'): string | null {
  const url = resolveHref(raw, origin);
  if (!url || url.origin !== origin) return null;
  return url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
}

export function classifyDestination(path: string): DestinationType {
  if (path.startsWith('/ai/')) return 'ai_detail';
  if (path.startsWith('/category/')) return 'category';
  if (path.startsWith('/query/')) return 'search';
  if (path.startsWith('/best/')) return 'best';
  if (path === '/explore' || path.startsWith('/explore/')) return 'explore';
  return 'other';
}

export function classifyClick(target: ClickTarget): AnalyticsEvent | null {
  const href = target.href.trim();
  if (href.startsWith('#')) {
    return {
      name: 'anchor_click',
      params: { anchor_id: href.slice(1), page_path: normalizePath(target.sourcePath, target.origin) ?? '/' },
    };
  }

  const url = resolveHref(href, target.origin);
  if (!url) return null;
  const sourcePath = normalizePath(target.sourcePath, target.origin) ?? '/';

  if (url.origin !== target.origin) {
    return {
      name: 'outbound_visit',
      params: { destination_domain: url.hostname, source_path: sourcePath },
    };
  }

  const linkPath = normalizePath(url.pathname, target.origin) ?? '/';

  if (target.analyticsType === 'pagination') {
    return {
      name: 'pagination_click',
      params: {
        target_page: target.targetPage ?? '',
        current_page: target.currentPage ?? '',
        route: linkPath,
      },
    };
  }

  if (target.analyticsType === 'catalog_control') {
    return {
      name: 'catalog_control_click',
      params: {
        control_type: target.controlType ?? 'other',
        value: target.controlValue ?? '',
        source_path: sourcePath,
      },
    };
  }

  return {
    name: 'internal_link_click',
    params: {
      link_url: linkPath,
      link_location: target.analyticsLocation || target.locationHint || 'other',
      destination_type: classifyDestination(linkPath),
      source_path: sourcePath,
    },
  };
}

export function buildPayload(params: AnalyticsParams = {}): Record<string, string | number> {
  const payload: Record<string, string | number> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const name = key.trim().slice(0, MAX_NAME_LENGTH);
    if (!name) return;
    if (typeof value === 'number') {
      payload[name] = Number.isFinite(value) ? value : 0;
      return;
    }
    payload[name] = value.replace(/[?#].*$/, '').slice(0, MAX_VALUE_LENGTH);
  });
  return payload;
}

export function getUnseenThresholds(percent: number, seen: ReadonlySet<number>): number[] {
  return SCROLL_THRESHOLDS.filter((threshold) => percent >= threshold && !seen.has(threshold));
}

export function calculateScrollPercent(scrollTop: number, viewportHeight: number, scrollHeight: number): number {
  const scrollable = scrollHeight - viewportHeight;
  if (scrollable <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((scrollTop / scrollable) * 100)));
}

export function createTracker(target?: AnalyticsTarget) {
  return {
    emit(name: string, params: AnalyticsParams = {}) {
      if (!target) return;
      const eventName = name.trim().slice(0, MAX_NAME_LENGTH);
      const payload = buildPayload(params);
      // Analytics failures must never interrupt page behavior.
      try {
        target.gtag?.('event', eventName, payload);
        target.clarity?.('event', eventName);
      } catch {
        // Third-party analytics must never break page interactions.
      }
    },
  };
}

export function createScrollEmitter(options: {
  target?: AnalyticsTarget;
  seen: Set<number>;
  getPercent: () => number;
  getPagePath: () => string;
}) {
  const tracker = createTracker(options.target);
  return () => {
    getUnseenThresholds(options.getPercent(), options.seen).forEach((threshold) => {
      options.seen.add(threshold);
      tracker.emit('scroll_depth', { percent_scrolled: threshold, page_path: options.getPagePath() });
    });
  };
}

export function getBrowserTarget(): AnalyticsTarget | undefined {
  if (typeof window === 'undefined') return undefined;
  return window;
}

export function trackEvent(name: string, params: AnalyticsParams = {}) {
  createTracker(getBrowserTarget()).emit(name, params);
}
