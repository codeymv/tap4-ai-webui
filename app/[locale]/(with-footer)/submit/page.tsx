import type { Metadata } from 'next';
import { Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { languageAlternates, socialMetadata } from '@/lib/seo';
import Faq from '@/components/Faq';

import SubmitForm from './SubmitForm';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: 'Metadata.submit',
  });
  const submitT = await getTranslations({ locale, namespace: 'Submit' });
  const title = t('title');
  const description = submitT('subTitle');
  const path = '/submit';

  return {
    title: { absolute: title },
    description,
    alternates: languageAlternates(locale, path),
    ...socialMetadata({ locale, path, title, description }),
  };
}

export default function Page({ searchParams }: { searchParams?: { website?: string; url?: string; mode?: string } }) {
  const t = useTranslations('Submit');
  const initialWebsite = typeof searchParams?.website === 'string' ? searchParams.website.slice(0, 120) : '';
  const initialUrl = typeof searchParams?.url === 'string' ? searchParams.url.slice(0, 2048) : '';
  const updateMode = searchParams?.mode === 'update';

  return (
    <div className='mx-auto w-full max-w-pc'>
      <div className='flex flex-col items-center px-4 pt-10 lg:px-6 lg:pt-16'>
        <span className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white/65'>
          <Send className='size-3.5 text-brand-light' />
          GetAITools
        </span>
        <h1 className='text-gradient mt-5 max-w-3xl text-balance text-center text-3xl font-bold tracking-tight lg:text-5xl'>
          {t('title')}
        </h1>
        <h2 className='mt-4 max-w-2xl text-balance text-center text-sm leading-7 text-white/55 lg:text-base'>
          {t('subTitle')}
        </h2>
        <SubmitForm initialWebsite={initialWebsite} initialUrl={initialUrl} updateMode={updateMode} />
      </div>
      <Faq />
    </div>
  );
}
