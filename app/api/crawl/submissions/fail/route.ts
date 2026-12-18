import { NextRequest, NextResponse } from 'next/server';
import getDatabase from '@/db/d1';
import { z, ZodError } from 'zod';

import verifyWorkerAuthorization from '@/lib/crawler/worker-auth';

export const runtime = 'nodejs';
const schema = z
  .object({
    submissionId: z.number().int().positive().safe(),
    reason: z.enum([
      'invalid_url',
      'inaccessible',
      'insufficient_content',
      'unsafe_url',
      'ambiguous_navigation_url',
      'catalog_changed',
    ]),
  })
  .strict();

export async function POST(req: NextRequest) {
  if (!verifyWorkerAuthorization(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { submissionId, reason } = schema.parse(await req.json());
    const result = await getDatabase()
      .prepare(
        `INSERT INTO submission_review_failure (submission_id, reason)
      SELECT id, ? FROM submit WHERE id = ? AND status = 0
      ON CONFLICT(submission_id) DO UPDATE SET reason = excluded.reason
      WHERE submission_review_failure.reason = excluded.reason`,
      )
      .bind(reason, submissionId)
      .run();
    if (!result.meta.changes) {
      return NextResponse.json(
        { code: 'not_pending', error: 'Submission is no longer in the automatic queue' },
        { status: 409 },
      );
    }
    return NextResponse.json({ status: 'manual_review', submissionId });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid failure report' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Could not record failure' }, { status: 500 });
  }
}
