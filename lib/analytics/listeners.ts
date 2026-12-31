import {
  calculateScrollPercent,
  classifyClick,
  createScrollEmitter,
  createTracker,
  getBrowserTarget,
  normalizePath,
  trackEvent,
} from './track';

const SEEN_SCROLL_KEY = 'analytics:scroll_depth';

let fallbackSeen = new Set<number>();

function loadSeenThresholds(): Set<number> {
  try {
    const raw = window.sessionStorage?.getItem(SEEN_SCROLL_KEY);
    if (!raw) return fallbackSeen;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallbackSeen;
    return new Set(parsed.filter((value): value is number => typeof value === 'number'));
  } catch {
    return fallbackSeen;
  }
}

function saveSeenThresholds(seen: Set<number>) {
  fallbackSeen = seen;
  try {
    window.sessionStorage?.setItem(SEEN_SCROLL_KEY, JSON.stringify(Array.from(seen)));
  } catch {
    // Session storage may be unavailable in restricted browsing modes.
  }
}

function getScrollPercent(): number {
  const doc = document.documentElement;
  return calculateScrollPercent(window.scrollY || doc.scrollTop || 0, window.innerHeight, doc.scrollHeight);
}

function inferLinkLocation(anchor: HTMLAnchorElement): string {
  const { analyticsLocation } = anchor.closest<HTMLElement>('[data-analytics-location]')?.dataset ?? {};
  if (analyticsLocation) return analyticsLocation;
  if (anchor.closest('nav[aria-label="Breadcrumb"]')) return 'breadcrumb';
  if (anchor.closest('nav')) return 'nav';
  if (anchor.closest('footer')) return 'footer';
  if (anchor.closest('article')) return 'card';
  return 'other';
}

export function attachAnalyticsListeners(): () => void {
  const { origin } = window.location;
  const seen = loadSeenThresholds();
  const emitScroll = createScrollEmitter({
    target: getBrowserTarget(),
    seen,
    getPercent: getScrollPercent,
    getPagePath: () => normalizePath(window.location.pathname, origin) ?? '/',
  });

  const handleClick = (event: MouseEvent) => {
    const element = event.target;
    if (!(element instanceof Element)) return;
    const anchor = element.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;
    const result = classifyClick({
      href: anchor.getAttribute('href') ?? '',
      origin,
      sourcePath: window.location.pathname,
      analyticsType: anchor.dataset.analyticsType,
      analyticsLocation: anchor.dataset.analyticsLocation,
      controlType: anchor.dataset.controlType,
      controlValue: anchor.dataset.controlValue,
      targetPage: anchor.dataset.targetPage,
      currentPage: anchor.dataset.currentPage,
      locationHint: inferLinkLocation(anchor),
    });
    if (result) trackEvent(result.name, result.params);
  };

  const handleScroll = () => {
    const path = normalizePath(window.location.pathname, origin);
    if (!path || !path.startsWith('/ai/')) return;
    emitScroll();
    saveSeenThresholds(seen);
  };

  document.addEventListener('click', handleClick);
  window.addEventListener('scroll', handleScroll, { passive: true });

  return () => {
    document.removeEventListener('click', handleClick);
    window.removeEventListener('scroll', handleScroll);
  };
}

export function trackSoftPageView(pathname: string) {
  const target = getBrowserTarget();
  if (!target || typeof document === 'undefined') return;
  const path = normalizePath(pathname, window.location.origin) ?? '/';
  createTracker(target).emit('page_view', {
    page_path: path,
    page_location: `${window.location.origin}${path}`,
    page_title: document.title,
  });
}
