'use client';

import { useCallback, useState } from 'react';

import { useRouter } from '@/app/navigation';

import { disableGoogleAutoSelect, notifyAuthChanged } from './one-tap-client';

export default function useSignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const signOut = useCallback(
    async (destination = '/sign-in') => {
      setBusy(true);
      try {
        await fetch('/api/auth/signout', { credentials: 'same-origin', method: 'POST' });
      } finally {
        disableGoogleAutoSelect();
        notifyAuthChanged();
        setBusy(false);
        router.replace(destination);
        router.refresh();
      }
    },
    [router],
  );

  return { busy, signOut };
}
