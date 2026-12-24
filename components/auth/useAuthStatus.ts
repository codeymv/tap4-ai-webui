'use client';

import { useCallback, useEffect, useState } from 'react';

import { AUTH_CHANGED_EVENT } from './one-tap-client';

export default function useAuthStatus() {
  const [signedIn, setSignedIn] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) {
        setSignedIn(false);
        return;
      }
      const body = (await response.json()) as { signedIn?: boolean };
      setSignedIn(body.signedIn === true);
    } catch {
      setSignedIn(false);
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

  return { refresh, signedIn };
}
