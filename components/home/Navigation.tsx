'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { NAV_LINKS } from '@/lib/constants';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/lib/ui-styles';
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
      <header className='sticky left-0 top-0 z-50 w-full border-b border-white/[0.08] bg-[#07070D]'>
        <nav className='mx-auto flex h-14 max-w-pc items-center gap-6 px-4 lg:px-6'>
          <Link className='flex shrink-0 items-center gap-2.5' href='/' title={t('title')}>
            <BaseImage
              alt=''
              height={32}
              src='/images/tap4-ai.svg'
              title={t('title')}
              width={32}
              className='size-8 rounded-lg'
            />
            <span className='text-base font-bold tracking-tight text-white'>GetAITools</span>
          </Link>
          <ul className='ml-2 hidden h-full items-center gap-1 lg:flex'>
            {NavLinks.filter((item) => item.code !== 'submit').map((item) => {
              const isActive = pathname === item.href || (pathname.includes(item.href) && item.href !== '/');
              return (
                <li key={item.code}>
                  <Link
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex h-10 items-center rounded-lg px-3 text-sm font-medium text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
                      isActive && 'bg-white/[0.06] text-white',
                    )}
                    href={item.href}
                    title={item.code}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className='ml-auto flex items-center gap-2'>
            {user ? (
              <AccountMenu user={user} />
            ) : (
              <Link className={cn(SECONDARY_BUTTON, 'h-10 px-3.5')} href='/sign-in'>
                {t('signIn')}
              </Link>
            )}
            <Link className={cn(PRIMARY_BUTTON, 'hidden h-10 px-4 sm:inline-flex')} href='/submit'>
              <Plus className='size-4' />
              {t('submit')}
            </Link>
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
