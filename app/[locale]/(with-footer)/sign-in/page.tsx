import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { getAuthConfig, safeReturnTo } from '@/lib/auth/config';
import getCurrentUser from '@/lib/auth/session';
import { siteUrlFor, socialMetadata } from '@/lib/seo';
import SignInPanel from '@/components/auth/SignInPanel';
import SignOutButton from '@/components/auth/SignOutButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Auth' });
  const title = t('signInTitle');
  const description = t('signInDescription');
  const path = '/sign-in';
  return {
    title: { absolute: `${title} | GetAITools` },
    description,
    alternates: { canonical: siteUrlFor(path) },
    robots: { follow: false, index: false },
    ...socialMetadata({ path, title, description }),
  };
}

export default async function Page({ searchParams }: { searchParams?: { error?: string; returnTo?: string } }) {
  const t = await getTranslations('Auth');
  const config = getAuthConfig();
  const returnTo = safeReturnTo(searchParams?.returnTo);
  const user = await getCurrentUser();

  return (
    <div className='mx-auto flex w-full max-w-pc flex-col items-center px-4 py-14 lg:px-6 lg:py-20'>
      {user ? (
        <div className='glass-panel flex w-full max-w-md flex-col gap-4 rounded-3xl p-6 shadow-card'>
          <h1 className='text-2xl font-semibold text-white'>{t('signedIn')}</h1>
          <p className='text-sm leading-6 text-white/65'>
            {t('signedInBody', { account: user.display_name || user.email || 'Google account' })}
          </p>
          <div className='flex flex-wrap gap-3'>
            <a
              className='flex h-11 items-center rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-4 text-sm font-semibold text-white'
              href={returnTo}
            >
              {t('continue')}
            </a>
            <SignOutButton />
          </div>
        </div>
      ) : (
        <>
          <h1 className='text-gradient text-balance text-center text-3xl font-bold tracking-tight lg:text-4xl'>
            {t('signInTitle')}
          </h1>
          <p className='mt-3 max-w-md text-balance text-center text-sm leading-6 text-white/55'>
            {t('signInDescription')}
          </p>
          <div className='mt-8 flex w-full justify-center'>
            <SignInPanel clientId={config?.clientId} error={searchParams?.error} returnTo={returnTo} />
          </div>
        </>
      )}
    </div>
  );
}
