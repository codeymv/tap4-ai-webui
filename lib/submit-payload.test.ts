import { describe, expect, it } from 'vitest';

import buildSubmissionBody from './submit-payload';
import submissionSchema from './submit-schema';

describe('submit form payload contract', () => {
  it('produces the exact name/url shape required by /api/submit', () => {
    const body = buildSubmissionBody({ website: '  Example AI  ', url: ' https://example.com/ ' });
    expect(body).toEqual({ name: 'Example AI', url: 'https://example.com/' });
    expect(submissionSchema.parse(body)).toEqual(body);
  });

  it('catches a regression back to form field names', () => {
    expect(() => submissionSchema.parse({ website: 'Example AI', url: 'https://example.com/' })).toThrow();
  });
});
