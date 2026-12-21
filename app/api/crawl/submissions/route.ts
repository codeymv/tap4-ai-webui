import { NextRequest, NextResponse } from 'next/server';
import getDatabase from '@/db/d1';
import { z, ZodError } from 'zod';

import { revalidateCatalog } from '@/lib/catalog-cache';
import verifyWorkerAuthorization from '@/lib/crawler/worker-auth';

import findNavigationMatch from '../../../../lib/crawler/navigation-match';
import { normalizeUrl } from '../../../../lib/crawler/normalize';
import submissionName from '../../../../lib/crawler/submission-name';
import {
  haveSameHttpHost,
  isSubmissionCoverUrl,
  publicationContentSchema,
} from '../../../../lib/crawler/worker-contract';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const resultSchema = publicationContentSchema.extend({ submissionId: z.number().int().positive().safe() }).strict();

export async function GET(req: NextRequest) {
  if (!verifyWorkerAuthorization(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const db = getDatabase();
  try {
    const [submissions, categories, revision] = await db.batch([
      db.prepare(`SELECT id, name, url FROM submit WHERE status = 0
        AND NOT EXISTS (SELECT 1 FROM submission_review_failure f WHERE f.submission_id = submit.id)
        ORDER BY is_feature DESC, created_at ASC, id ASC LIMIT 10`),
      db.prepare('SELECT name, title FROM navigation_category WHERE del_flag = 0 ORDER BY sort, name'),
      db.prepare('SELECT revision FROM navigation_revision WHERE id = 1'),
    ]);
    if (!revision.results.length) return NextResponse.json({ error: 'Missing catalog revision' }, { status: 503 });
    return NextResponse.json({ reviewApiVersion: 2, submissions: submissions.results, categories: categories.results });
  } catch {
    return NextResponse.json({ error: 'Could not load submissions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyWorkerAuthorization(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const input = resultSchema.parse(await req.json());
    const db = getDatabase();
    const submission = await db
      .prepare(
        `SELECT url FROM submit WHERE id = ? AND status = 0
        AND NOT EXISTS (SELECT 1 FROM submission_review_failure f WHERE f.submission_id = submit.id)`,
      )
      .bind(input.submissionId)
      .first<{ url: string | null }>();
    if (!submission?.url) {
      return NextResponse.json({ code: 'not_pending', error: 'Submission is not pending' }, { status: 409 });
    }
    const canonicalUrl = normalizeUrl(input.canonicalUrl);
    if (!haveSameHttpHost(submission.url, canonicalUrl)) {
      return NextResponse.json({ error: 'Invalid source host' }, { status: 400 });
    }
    const categoryName = input.categoryName || 'other';
    const category = await db
      .prepare('SELECT name FROM navigation_category WHERE name = ? AND del_flag = 0')
      .bind(categoryName)
      .first<{ name: string }>();
    if (!category) return NextResponse.json({ error: 'Invalid category' }, { status: 400 });

    // D1 batch executes these statements transactionally. The conditional insert makes
    // a stale or concurrent submission unable to modify a published listing.
    const match = await findNavigationMatch(db, canonicalUrl);
    const name = match.name || submissionName(canonicalUrl, input.submissionId);
    if (input.imageUrl && !isSubmissionCoverUrl(input.imageUrl, canonicalUrl, name, input.submissionId)) {
      return NextResponse.json({ error: 'Invalid image host or cover path' }, { status: 400 });
    }
    const pending = `EXISTS (SELECT 1 FROM submit WHERE id = ? AND status = 0 AND url = ?
      AND NOT EXISTS (SELECT 1 FROM submission_review_failure f WHERE f.submission_id = submit.id))
      AND EXISTS (SELECT 1 FROM navigation_revision WHERE id = 1 AND revision = ?)`;
    // prettier-ignore
    const publication = match.name
      ? db
        .prepare(
          `UPDATE web_navigation SET title = ?, content = ?, detail = ?,
          image_url = COALESCE(?, image_url), thumbnail_url = COALESCE(?, thumbnail_url),
          collection_time = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), tag_name = ?, category_name = ?
          WHERE name = ? AND ${pending}`,
        )
        .bind(
          input.title,
          input.description,
          input.detail,
          input.imageUrl,
          input.imageUrl,
          categoryName,
          categoryName,
          name,
          input.submissionId,
          submission.url,
          match.revision,
        )
      : db
        .prepare(
          `INSERT INTO web_navigation
          (name, title, content, detail, url, image_url, thumbnail_url, collection_time, tag_name, category_name)
          SELECT ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?, ? WHERE ${pending}
          ON CONFLICT(url) WHERE url IS NOT NULL DO NOTHING`,
        )
        .bind(
          name,
          input.title,
          input.description,
          input.detail,
          canonicalUrl,
          input.imageUrl,
          input.imageUrl,
          categoryName,
          categoryName,
          input.submissionId,
          submission.url,
          match.revision,
        );
    const [insert, update] = await db.batch([
      publication,
      db.prepare('UPDATE submit SET status = 1 WHERE id = ? AND status = 0 AND changes() = 1').bind(input.submissionId),
    ]);
    // D1 counts trigger writes in insert.meta.changes; the guarded submit update
    // is the authoritative indication that exactly one publication occurred.
    if (!insert.success || Number(update.meta.changes) !== 1) {
      return NextResponse.json(
        { code: 'catalog_changed', error: 'Submission or catalog changed; retry' },
        { status: 409 },
      );
    }
    revalidateCatalog({ categoryName, toolName: name });
    return NextResponse.json({ status: 'published', submissionId: input.submissionId });
  } catch (error) {
    if (error instanceof Error && error.message === 'ambiguous_navigation_url') {
      return NextResponse.json(
        { code: 'ambiguous_navigation_url', error: 'Multiple existing URLs match; manual review required' },
        { status: 409 },
      );
    }
    if (error instanceof ZodError || error instanceof SyntaxError || error instanceof TypeError) {
      return NextResponse.json({ error: 'Invalid publication data' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Could not publish submission' }, { status: 500 });
  }
}
