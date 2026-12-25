'use client';

import { useTranslations } from 'next-intl';

import useSignOut from './useSignOut';

export default function SignOutButton({ className }: { className?: string }) {
  const t = useTranslations('Auth');
  const { busy, signOut } = useSignOut();

  return (
    <button
      className={
        className ||
        'rounded-lg border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-60'
      }
      disabled={busy}
      onClick={() => signOut()}
      type='button'
    >
      {t('signOut')}
    </button>
  );
}
