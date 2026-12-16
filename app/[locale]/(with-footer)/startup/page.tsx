import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { languageAlternates, socialMetadata } from '@/lib/seo';
import { formatTime } from '@/lib/utils/timeUtils';
import Faq from '@/components/Faq';

import DesktopTable from './DesktopTable';
import MobileTable from './MobileTable';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Startup' });
  const title = t('title');
  const description = t('subTitle');
  const path = '/startup';
  return {
    title,
    description,
    alternates: languageAlternates(locale, path),
    ...socialMetadata({ locale, path, title, description }),
  };
}

export default function Page() {
  const t = useTranslations('Startup');

  return (
    <div className='w-full'>
      <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
        <div className='flex flex-col items-center gap-3 py-10 text-center lg:py-16'>
          <h1 className='text-gradient max-w-3xl text-balance text-3xl font-bold tracking-tight lg:text-5xl'>
            {t('title')}
          </h1>
          <h2 className='max-w-3xl text-balance text-sm leading-7 text-white/55 lg:text-base'>{t('subTitle')}</h2>
          <p className='mt-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-xs text-white/60'>
            {t('updateTime')} {formatTime(new Date().setDate(new Date().getDate() - 1), 'YYYY-MM-DD')}
          </p>
        </div>
        <DesktopTable />
        <MobileTable />
      </div>
      <Faq />
    </div>
  );
}
