'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/app/navigation';

import type { AuthStatusUser } from './useAuthStatus';
import useSignOut from './useSignOut';

export default function AccountMenu({ user }: { user: AuthStatusUser }) {
  const t = useTranslations('Navigation');
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { busy, signOut } = useSignOut();

  const name = user.displayName || user.email?.split('@')[0] || t('account');

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className='relative' ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup='menu'
        className='inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] pl-1.5 pr-3 text-sm font-medium text-white/85 transition-colors hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
        onClick={() => setOpen((value) => !value)}
        type='button'
      >
        {user.avatarUrl && !imageFailed ? (
          // Arbitrary Google profile image hosts cannot be declared in the static Next Image configuration.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=''
            className='size-6 rounded-full object-cover'
            onError={() => setImageFailed(true)}
            referrerPolicy='no-referrer'
            src={user.avatarUrl}
          />
        ) : (
          <span className='flex size-6 items-center justify-center rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] text-xs font-semibold text-white'>
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className='max-w-[120px] truncate'>{name}</span>
        <ChevronDown className='size-3.5 text-white/55' />
      </button>
      {open && (
        <div
          className='absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-white/10 bg-[#0B0C15] p-1.5 shadow-2xl'
          role='menu'
        >
          <Link
            className='flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
            href='/dashboard'
            onClick={() => setOpen(false)}
            role='menuitem'
          >
            <LayoutDashboard className='size-4 text-white/60' />
            {t('dashboard')}
          </Link>
          <button
            className='flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-60'
            disabled={busy}
            onClick={() => {
              setOpen(false);
              signOut();
            }}
            role='menuitem'
            type='button'
          >
            <LogOut className='size-4 text-white/60' />
            {t('signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
