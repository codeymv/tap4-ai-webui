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
        'inline-flex h-11 items-center justify-center rounded-lg border border-white/[0.08] px-4 text-sm font-medium text-white/80 transition-colors hover:bg-white/[0.06] disabled:opacity-60'
      }
      disabled={busy}
      onClick={() => signOut()}
      type='button'
    >
      {busy ? 'Signing out…' : t('signOut')}
    </button>
  );
}
