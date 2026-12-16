'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

function BarItem({ className }: { className: string }) {
  return (
    <span
      className={cn(
        'absolute left-0 top-0 block h-[2px] w-[18px] rounded-full bg-white transition duration-300 ease-in-out',
        className,
      )}
    />
  );
}

export default function MenuBtn({
  open,
  onClick,
}: {
  open: boolean;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const t = useTranslations('Navigation');

  return (
    <button
      type='button'
      aria-label={t('menu')}
      aria-expanded={open}
      aria-controls={open ? 'mobile-navigation-drawer' : undefined}
      className='relative flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
      onClick={onClick}
    >
      <div className='relative block h-4 w-[18px]'>
        <BarItem className={open ? 'top-1/2 rotate-45' : 'top-[3px]'} />
        <BarItem className={open ? 'top-1/2 opacity-0' : 'top-1/2 -translate-y-1/2'} />
        <BarItem className={open ? 'top-1/2 -rotate-45' : 'bottom-[3px] top-auto'} />
      </div>
      <span className='sr-only'>{t('menu')}</span>
    </button>
  );
}
