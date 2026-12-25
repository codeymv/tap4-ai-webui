import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { siteUrlFor, socialMetadata } from '@/lib/seo';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.privacy' });
  const title = t('title');
  const description = t('description');
  const path = '/privacy-policy';
  return {
    title,
    description,
    alternates: { canonical: siteUrlFor(path) },
    ...socialMetadata({ path, title, description }),
  };
}

export default async function Page() {
  const t = await getTranslations('FooterNavigation.privacyPolicy');

  return (
    <main className='mx-auto w-full max-w-3xl px-4 py-12 lg:px-6 lg:py-16'>
      <h1 className='text-2xl font-bold text-white'>{t('1-h1')}</h1>
      <p className='mt-4 text-sm leading-6 text-white/70'>{t('1-p')}</p>
      <h2 className='mt-8 text-lg font-semibold text-white'>{t('2-h2')}</h2>
      <p className='mt-2 text-sm leading-6 text-white/70'>{t('2-p')}</p>
      <h2 className='mt-8 text-lg font-semibold text-white'>{t('3-h2')}</h2>
      <p className='mt-2 text-sm leading-6 text-white/70'>{t('3-p')}</p>
      <h2 className='mt-8 text-lg font-semibold text-white'>{t('4-h2')}</h2>
      <p className='mt-2 text-sm leading-6 text-white/70'>{t('4-p')}</p>
      <h2 className='mt-8 text-lg font-semibold text-white'>{t('5-h2')}</h2>
      <p className='mt-2 text-sm leading-6 text-white/70'>{t('5-p')}</p>
    </main>
  );
}
