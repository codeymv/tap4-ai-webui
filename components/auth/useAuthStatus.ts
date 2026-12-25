'use client';

import { useCallback, useEffect, useState } from 'react';

import { AUTH_CHANGED_EVENT } from './one-tap-client';

export type AuthStatusUser = {
  avatarUrl: string | null;
  displayName: string | null;
  email: string | null;
};

export default function useAuthStatus() {
  const [user, setUser] = useState<AuthStatusUser | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) {
        setUser(null);
        return;
      }
      const body = (await response.json()) as Partial<AuthStatusUser> & { signedIn?: boolean };
      if (body.signedIn !== true) {
        setUser(null);
        return;
      }
      setUser({
        avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl : null,
        displayName: typeof body.displayName === 'string' ? body.displayName : null,
        email: typeof body.email === 'string' ? body.email : null,
      });
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onAuthChanged = () => {
      refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_CHANGED_EVENT) refresh();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  return { refresh, signedIn: Boolean(user), user };
}
