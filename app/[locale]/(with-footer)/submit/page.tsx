import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { getAuthConfig } from '@/lib/auth/config';
import getCurrentUser from '@/lib/auth/session';
import { siteUrlFor, socialMetadata } from '@/lib/seo';
import Faq from '@/components/Faq';

import SubmitForm from './SubmitForm';

export const dynamic = 'force-dynamic';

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
    alternates: { canonical: siteUrlFor(path) },
    ...socialMetadata({ path, title, description }),
  };
}

export default async function Page() {
  const t = await getTranslations('Submit');
  const config = getAuthConfig();
  const user = await getCurrentUser();

  return (
    <div className='mx-auto w-full max-w-pc'>
      <div className='flex flex-col items-center px-4 pt-10 lg:px-6 lg:pt-14'>
        <h1 className='text-3xl font-bold tracking-tight text-white'>{t('title')}</h1>
        <SubmitForm clientId={config?.clientId} signedIn={Boolean(user)} />
      </div>
      <Faq />
    </div>
  );
}
