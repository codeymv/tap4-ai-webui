'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useRouter } from '@/app/navigation';

import { disableGoogleAutoSelect, notifyAuthChanged } from './one-tap-client';

export default function SignOutButton({ className }: { className?: string }) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/signout', { credentials: 'same-origin', method: 'POST' });
    } finally {
      disableGoogleAutoSelect();
      notifyAuthChanged();
      setBusy(false);
      router.replace('/sign-in');
      router.refresh();
    }
  };

  return (
    <button
      className={
        className ||
        'rounded-lg border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-60'
      }
      disabled={busy}
      onClick={onClick}
      type='button'
    >
      {t('signOut')}
    </button>
  );
}
