import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { revalidateCatalog } from '@/lib/catalog-cache';
import verifyWorkerAuthorization from '@/lib/crawler/worker-auth';
import { workerResultSchema } from '@/lib/crawler/worker-contract';
import createCrawlerWorkerStore from '@/lib/crawler/worker-store';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!verifyWorkerAuthorization(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const input = workerResultSchema.parse(await req.json());
    const result = await createCrawlerWorkerStore().complete(input);
    revalidateCatalog({ categoryName: result.categoryName, toolName: result.name });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Worker result failed';
    let status = 500;
    if (
      error instanceof ZodError ||
      error instanceof SyntaxError ||
      message.includes('invalid_category') ||
      message.includes('invalid_canonical_origin') ||
      message.includes('invalid_image_origin')
    ) {
      status = 400;
    }
    if (message.includes('invalid_or_expired_lease')) status = 409;
    return NextResponse.json({ error: message }, { status });
  }
}
