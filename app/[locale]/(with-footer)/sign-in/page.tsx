import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { getAuthConfig, safeReturnTo } from '@/lib/auth/config';
import getCurrentUser from '@/lib/auth/session';
import { siteUrlFor, socialMetadata } from '@/lib/seo';
import { PRIMARY_BUTTON, SURFACE } from '@/lib/ui-styles';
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
    <div className='mx-auto flex w-full max-w-pc flex-col items-center px-4 py-14 lg:py-20'>
      {user ? (
        <div className={`${SURFACE} flex w-full max-w-md flex-col gap-4 p-6`}>
          <h1 className='text-xl font-semibold text-white'>{t('signedIn')}</h1>
          <p className='text-sm text-white/60'>
            {t('signedInBody', { account: user.display_name || user.email || 'Google account' })}
          </p>
          <div className='flex flex-wrap gap-3'>
            <a className={PRIMARY_BUTTON} href={returnTo}>
              {t('continue')}
            </a>
            <SignOutButton />
          </div>
        </div>
      ) : (
        <SignInPanel clientId={config?.clientId} error={searchParams?.error} returnTo={returnTo} />
      )}
    </div>
  );
}
