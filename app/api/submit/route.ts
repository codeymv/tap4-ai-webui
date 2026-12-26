import { NextRequest, NextResponse } from 'next/server';
import { createSubmission } from '@/db/queries';
import { z } from 'zod';

import { getAuthConfig, isAllowedOrigin } from '@/lib/auth/config';
import getCurrentUser from '@/lib/auth/session';
import submissionSchema from '@/lib/submit-schema';

export async function POST(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) {
    return NextResponse.json({ error: 'Google sign-in is not configured' }, { status: 503 });
  }
  if (!isAllowedOrigin(req.headers.get('origin'), config.siteUrl)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { code: 'sign_in_required', error: 'Sign in with Google to submit a tool' },
      { headers: { 'Cache-Control': 'private, no-store' }, status: 401 },
    );
  }

  try {
    const input = submissionSchema.parse(await req.json());
    const created = await createSubmission({ email: user.email || '', name: input.name, url: input.url }, user.id);
    return NextResponse.json({ created, message: created ? 'Success' : 'Already listed' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid submission' }, { status: 400 });
    }
    console.error('Submission failed', error);
    return NextResponse.json({ error: 'Unable to save submission' }, { status: 500 });
  }
}
