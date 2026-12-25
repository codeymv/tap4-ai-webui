import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { siteUrlFor, socialMetadata } from '@/lib/seo';
import { formatTime } from '@/lib/utils/timeUtils';
import Faq from '@/components/Faq';

import DesktopTable from './DesktopTable';
import MobileTable from './MobileTable';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.startup' });
  const title = t('title');
  const description = t('description');
  const path = '/startup';
  return {
    title,
    description,
    alternates: { canonical: siteUrlFor(path) },
    ...socialMetadata({ path, title, description }),
  };
}

export default function Page() {
  const t = useTranslations('Startup');

  return (
    <div className='w-full'>
      <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
        <div className='flex flex-col items-center gap-2 py-10 text-center lg:py-14'>
          <h1 className='text-3xl font-bold tracking-tight text-white'>{t('title')}</h1>
          <p className='text-xs text-white/45'>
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
