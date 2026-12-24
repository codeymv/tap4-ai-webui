export const SUBMIT_DRAFT_KEY = 'getaitools:submit-draft';
export const SUBMIT_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export type SubmitDraft = {
  name: string;
  url: string;
};

export function parseSubmitDraft(raw: string | null | undefined, now = Date.now()): SubmitDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { name?: unknown; savedAt?: unknown; url?: unknown };
    if (typeof parsed.name !== 'string' || typeof parsed.url !== 'string') return null;
    if (parsed.name.length > 120 || parsed.url.length > 2048) return null;
    if (
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      parsed.savedAt > now + 60_000 ||
      now - parsed.savedAt > SUBMIT_DRAFT_TTL_MS
    ) {
      return null;
    }
    return { name: parsed.name, url: parsed.url };
  } catch {
    return null;
  }
}

export function serializeSubmitDraft(draft: SubmitDraft, now = Date.now()): string {
  return JSON.stringify({ name: draft.name.slice(0, 120), savedAt: now, url: draft.url.slice(0, 2048) });
}
