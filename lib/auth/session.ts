import 'server-only';

import { cookies } from 'next/headers';

import getDatabase from '../../db/d1';
import { authCookieNames, getAuthConfig } from './config';
import type { AuthUser } from './db';
import { getSignedInUser } from './service';

export default async function getCurrentUser(): Promise<AuthUser | null> {
  const config = getAuthConfig();
  if (!config) return null;
  const token = cookies().get(authCookieNames(config).session)?.value;
  return getSignedInUser(getDatabase(), config, token);
}
