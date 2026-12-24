import { describe, expect, it } from 'vitest';

import { parseSubmitDraft, serializeSubmitDraft, SUBMIT_DRAFT_TTL_MS } from './submit-draft';

describe('submit draft storage', () => {
  it('round-trips a fresh draft', () => {
    const now = 1_700_000_000_000;
    const raw = serializeSubmitDraft({ name: 'Example AI', url: 'https://example.com' }, now);
    expect(parseSubmitDraft(raw, now + 1000)).toEqual({ name: 'Example AI', url: 'https://example.com' });
  });

  it('rejects expired, future, malformed, or oversized drafts', () => {
    const now = 1_700_000_000_000;
    expect(
      parseSubmitDraft(
        serializeSubmitDraft({ name: 'A', url: 'https://a.example' }, now),
        now + SUBMIT_DRAFT_TTL_MS + 1,
      ),
    ).toBeNull();
    expect(
      parseSubmitDraft(serializeSubmitDraft({ name: 'A', url: 'https://a.example' }, now + 120_000), now),
    ).toBeNull();
    expect(parseSubmitDraft('{not json', now)).toBeNull();
    expect(parseSubmitDraft(JSON.stringify({ name: 'A', savedAt: now }), now)).toBeNull();
    expect(
      parseSubmitDraft(JSON.stringify({ name: 'x'.repeat(121), url: 'https://a.example', savedAt: now }), now),
    ).toBeNull();
  });
});
