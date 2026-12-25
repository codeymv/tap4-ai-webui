/* eslint-disable @next/next/no-img-element */
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/app/navigation';

export default function NotFound() {
  const t = useTranslations('NotFound');
  return (
    <div className='flex min-h-[65vh] w-full flex-1 items-center justify-center px-4'>
      <div className='flex flex-col items-center gap-5 text-center'>
        <img src='/images/404.png' className='h-[208px] w-[323px] -translate-x-4' alt='404' />
        <h1 className='text-base font-medium text-white/60'>{t('title')}</h1>
        <Link
          href='/'
          className='inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-5 text-sm font-medium text-white/75 transition-colors hover:border-white/[0.08] hover:bg-white/[0.06] hover:text-white'
        >
          <ArrowLeft className='size-4' />
          {t('goHome')}
        </Link>
      </div>
    </div>
  );
}
