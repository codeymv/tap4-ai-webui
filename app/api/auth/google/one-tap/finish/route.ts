import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';
import { z } from 'zod';

import { authCookieNames, createCookieSpec, getAuthConfig, isAllowedOrigin } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { authJson, withAuthCookie } from '@/lib/auth/response';
import { finishGoogleOneTap } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const bodySchema = z
  .object({
    credential: z.string().min(1).max(16384),
    nonce: z.string().min(24).max(128),
  })
  .strict();

export async function POST(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return authJson({ error: 'google_unavailable' }, 503);
  if (!isAllowedOrigin(req.headers.get('origin'), config.siteUrl)) {
    return authJson({ error: 'invalid_origin' }, 403);
  }

  const clearBindingCookie = createCookieSpec(config, 'oneTap', '', 0, 'strict');
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return authJson({ error: 'invalid_request' }, 400, clearBindingCookie);
  }

  try {
    const bindingToken = req.cookies.get(authCookieNames(config).oneTap)?.value;
    const result = await finishGoogleOneTap(getDatabase(), config, {
      bindingToken,
      credential: body.credential,
      nonce: body.nonce,
    });
    return withAuthCookie(authJson({ signedIn: true }, 200, result.clearBindingCookie), result.sessionCookie);
  } catch (error) {
    if (!(error instanceof AuthError)) console.error('Google One Tap verification failed', error);
    return authJson({ error: 'sign_in_failed' }, 401, clearBindingCookie);
  }
}
