import { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { languageAlternates, socialMetadata } from '@/lib/seo';
import Faq from '@/components/Faq';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: 'Metadata.explore',
  });

  const title = t('title');
  const description = t('description');
  return {
    title: { absolute: title },
    description,
    keywords: t('keywords'),
    alternates: languageAlternates(locale, '/explore'),
    ...socialMetadata({ locale, path: '/explore', title, description }),
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const t = useTranslations('Explore');

  return (
    <div className='w-full'>
      <div className='mx-auto flex w-full max-w-pc flex-col items-center px-4 pb-4 lg:px-6'>
        <div className='relative my-10 flex w-full flex-col items-center gap-3 text-balance text-center lg:my-16'>
          <h1 className='text-gradient max-w-3xl text-3xl font-bold tracking-tight lg:text-5xl'>{t('title')}</h1>
          <h2 className='max-w-2xl text-sm leading-7 text-white/55 lg:text-base'>{t('subTitle')}</h2>
        </div>
        {children}
      </div>
      <Faq />
    </div>
  );
}
