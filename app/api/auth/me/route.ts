import { NextResponse } from 'next/server';

import { authJson } from '@/lib/auth/response';
import getCurrentUser from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json(
      {
        avatarUrl: user?.avatar_url ?? null,
        displayName: user?.display_name ?? null,
        email: user?.email ?? null,
        signedIn: Boolean(user),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    console.error('Failed to read auth status', error);
    return authJson({ avatarUrl: null, displayName: null, email: null, signedIn: false }, 200);
  }
}
