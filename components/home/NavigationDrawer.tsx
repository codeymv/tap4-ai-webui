'use client';

/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable jsx-a11y/no-static-element-interactions */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LayoutDashboard, LogOut, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { NAV_LINKS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Link, usePathname } from '@/app/navigation';

import useAuthStatus from '../auth/useAuthStatus';
import useSignOut from '../auth/useSignOut';

export default function NavigationDrawer({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const t = useTranslations('Navigation');
  const commonT = useTranslations('Common');
  const pathname = usePathname();
  const { user } = useAuthStatus();
  const { busy, signOut } = useSignOut();
  const [imageFailed, setImageFailed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const onDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) handleClose();
    };
    desktopQuery.addEventListener('change', onDesktopChange);
    if (desktopQuery.matches) handleClose();

    document.addEventListener('keydown', onKeyDown);
    return () => {
      desktopQuery.removeEventListener('change', onDesktopChange);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [open, handleClose]);

  if (!open) return null;

  return (
    <>
      <div aria-hidden='true' className='fixed inset-0 z-40 bg-black/60 lg:hidden' onClick={handleClose} />
      <div
        aria-label={t('menu')}
        aria-modal='true'
        className='fixed right-0 top-0 z-50 h-dvh w-[280px] overflow-y-auto border-l border-white/[0.08] bg-[#0B0C15] p-5 lg:hidden'
        id='mobile-navigation-drawer'
        ref={panelRef}
        role='dialog'
      >
        <div className='mb-4 flex items-center justify-between'>
          <span className='text-sm font-semibold text-white'>GetAITools</span>
          <button
            aria-label={commonT('close')}
            className='flex size-9 items-center justify-center rounded-lg border border-white/[0.08] text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
            onClick={handleClose}
            ref={closeRef}
            type='button'
          >
            <X className='size-4' />
          </button>
        </div>
        <ul className='flex flex-col gap-1'>
          {NAV_LINKS.map((item) => {
            const isActive = pathname === item.href || (pathname.includes(item.href) && item.href !== '/');
            return (
              <li key={item.code}>
                <Link
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex h-11 w-full items-center justify-between rounded-lg px-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
                    isActive && 'bg-white/[0.06] text-white',
                  )}
                  href={item.href}
                  onClick={handleClose}
                >
                  {t(`${item.code}`)}
                  <ArrowUpRight className='size-4 text-white/40' />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className='mt-3 border-t border-white/[0.08] pt-3'>
          {user ? (
            <div className='flex flex-col gap-1'>
              <div className='flex items-center gap-2.5 px-3 py-2'>
                {user.avatarUrl && !imageFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt=''
                    className='size-8 rounded-full object-cover'
                    onError={() => setImageFailed(true)}
                    referrerPolicy='no-referrer'
                    src={user.avatarUrl}
                  />
                ) : (
                  <span className='flex size-8 items-center justify-center rounded-lg bg-brand text-xs font-semibold text-white'>
                    {(user.displayName || user.email?.split('@')[0] || 'U').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className='truncate text-sm font-medium text-white/85'>
                  {user.displayName || user.email?.split('@')[0] || t('account')}
                </span>
              </div>
              <Link
                className='flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-white/80 hover:bg-white/[0.05] hover:text-white'
                href='/dashboard'
                onClick={handleClose}
              >
                <LayoutDashboard className='size-4 text-white/50' />
                {t('dashboard')}
              </Link>
              <button
                className='flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-white/80 hover:bg-white/[0.05] hover:text-white disabled:opacity-60'
                disabled={busy}
                onClick={() => {
                  handleClose();
                  signOut();
                }}
                type='button'
              >
                <LogOut className='size-4 text-white/50' />
                {busy ? 'Signing out…' : t('signOut')}
              </button>
            </div>
          ) : (
            <Link
              className='flex h-11 w-full items-center justify-between rounded-lg px-3 text-sm font-medium text-white/80 hover:bg-white/[0.05] hover:text-white'
              href='/sign-in'
              onClick={handleClose}
            >
              {t('signIn')}
              <ArrowUpRight className='size-4 text-white/40' />
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
