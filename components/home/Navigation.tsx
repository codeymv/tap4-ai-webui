'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { NAV_LINKS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Link, usePathname } from '@/app/navigation';

import AccountMenu from '../auth/AccountMenu';
import useAuthStatus from '../auth/useAuthStatus';
import BaseImage from '../image/BaseImage';
import MenuBtn from './MenuBtn';
import NavigationDrawer from './NavigationDrawer';

export default function Navigation() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const { user } = useAuthStatus();

  const [open, setOpen] = useState(false);

  const NavLinks = NAV_LINKS.map((item) => ({
    ...item,
    label: t(`${item.code}`),
  }));

  return (
    <>
      <header className='sticky left-0 top-0 z-50 w-full border-b border-white/[0.06] bg-[#07070D]/80 backdrop-blur-xl'>
        <nav className='mx-auto flex h-16 max-w-pc items-center gap-6 px-4 lg:px-6'>
          <Link className='group flex shrink-0 items-center gap-2.5' href='/' title={t('title')}>
            <BaseImage
              src='/images/tap4-ai.svg'
              alt=''
              title={t('title')}
              width={36}
              height={36}
              className='size-9 rounded-xl transition-transform duration-300 group-hover:scale-105'
            />
            <span className='text-[17px] font-bold tracking-tight text-white'>GetAITools</span>
          </Link>
          {/* pc */}
          <ul className='ml-4 hidden h-full items-center gap-1 lg:flex'>
            {NavLinks.filter((item) => item.code !== 'submit').map((item) => {
              const isActive = pathname === item.href || (pathname.includes(item.href) && item.href !== '/');
              return (
                <li key={item.code}>
                  <Link
                    href={item.href}
                    title={item.code}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center rounded-full px-4 py-2 text-sm font-medium text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                      isActive && 'bg-white/[0.08] text-white',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className='ml-auto flex items-center gap-2 sm:gap-3'>
            {user ? (
              <AccountMenu user={user} />
            ) : (
              <Link
                className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/[0.09] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
                href='/sign-in'
              >
                {t('signIn')}
              </Link>
            )}
            <Link
              href='/submit'
              className='hidden h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-4 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D] sm:inline-flex'
            >
              <Plus className='size-4' />
              {t('submit')}
            </Link>
            {/* mobile */}
            <div className='flex items-center lg:hidden'>
              <MenuBtn open={open} onClick={() => setOpen(!open)} />
            </div>
          </div>
        </nav>
      </header>
      <NavigationDrawer open={open} setOpen={setOpen} />
    </>
  );
}
