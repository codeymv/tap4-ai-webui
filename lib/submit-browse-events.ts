export type SubmitBrowseEventName =
  | 'submit_browse_view'
  | 'submit_browse_click'
  | 'submit_browse_complete'
  | 'submit_submit_with_browse_count';

export type SubmitBrowseEventParams = Record<string, string | number>;

type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};

export function buildSubmitBrowsePayload(params: SubmitBrowseEventParams = {}): Record<string, string | number> {
  const payload: Record<string, string | number> = {};
  Object.entries(params).forEach(([key, value]) => {
    const name = key.trim().slice(0, 40);
    if (!name) return;
    if (typeof value === 'number') {
      payload[name] = Number.isFinite(value) ? value : 0;
      return;
    }
    payload[name] = value.replace(/[?#].*$/, '').slice(0, 100);
  });
  return payload;
}

export function trackSubmitBrowseEvent(name: SubmitBrowseEventName, params: SubmitBrowseEventParams = {}) {
  if (typeof window === 'undefined') return;
  const target = window as AnalyticsWindow;
  const payload = buildSubmitBrowsePayload(params);
  try {
    target.gtag?.('event', name, payload);
    target.clarity?.('event', name);
  } catch {
    // Analytics must never interrupt the submission flow.
  }
}
