import { describe, expect, it } from 'vitest';

import submissionName from './submission-name';

describe('submission catalog name', () => {
  it('uses the domain as the prefix', () => {
    expect(submissionName('https://aigenjutsu.org/', 246)).toBe('aigenjutsu-org-246');
    expect(submissionName('https://www.Cup-Cut.pro/tool', 12)).toBe('cup-cut-pro-12');
  });

  it('strips trailing dots and normalizes separators', () => {
    expect(submissionName('https://example.co.uk./', 7)).toBe('example-co-uk-7');
    expect(submissionName('http://127.0.0.1:8080/', 3)).toBe('127-0-0-1-3');
  });
});
