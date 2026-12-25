import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import getDatabase from '@/db/d1';
import { getTranslations } from 'next-intl/server';

import { listUserSubmissions } from '@/lib/auth/db';
import getCurrentUser from '@/lib/auth/session';
import { siteUrlFor, socialMetadata } from '@/lib/seo';
import SignOutButton from '@/components/auth/SignOutButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Account' });
  const title = t('title');
  const description = t('subtitle');
  const path = '/dashboard';
  return {
    title: { absolute: `${title} | GetAITools` },
    description,
    alternates: { canonical: siteUrlFor(path) },
    robots: { follow: false, index: false },
    ...socialMetadata({ path, title, description }),
  };
}

const STATUS_KEYS: Record<number, 'statusPending' | 'statusPublished' | 'statusRejected'> = {
  0: 'statusPending',
  1: 'statusPublished',
  2: 'statusRejected',
};

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in?returnTo=/dashboard');

  const t = await getTranslations('Account');
  const submissions = await listUserSubmissions(getDatabase(), user.id);

  return (
    <div className='mx-auto w-full max-w-pc px-4 py-12 lg:px-6 lg:py-16'>
      <header className='flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h1 className='text-3xl font-bold tracking-tight text-white'>{t('title')}</h1>
          <p className='mt-2 text-sm text-white/55'>{t('subtitle')}</p>
          <p className='mt-1 text-xs text-white/45'>{user.display_name || user.email || 'Google account'}</p>
        </div>
        <div className='flex flex-wrap gap-3'>
          <a
            className='flex h-10 items-center rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-4 text-sm font-semibold text-white'
            href='/submit'
          >
            {t('submitTool')}
          </a>
          <SignOutButton className='h-10 rounded-xl border border-white/15 px-4 text-sm text-white/80 transition hover:bg-white/10' />
        </div>
      </header>

      {submissions.length === 0 ? (
        <p className='mt-10 rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-white/55'>
          {t('empty')}
        </p>
      ) : (
        <div className='mt-8 overflow-x-auto'>
          <table className='w-full min-w-[640px] border-collapse text-left text-sm'>
            <thead>
              <tr className='border-b border-white/10 text-xs uppercase tracking-wider text-white/50'>
                <th className='py-3 pr-4'>{t('tool')}</th>
                <th className='py-3 pr-4'>{t('url')}</th>
                <th className='py-3 pr-4'>{t('status')}</th>
                <th className='py-3'>{t('submittedAt')}</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((row) => (
                <tr key={row.id} className='border-b border-white/[0.06] text-white/80'>
                  <td className='py-3 pr-4 font-medium text-white'>{row.name || `#${row.id}`}</td>
                  <td className='max-w-xs truncate py-3 pr-4'>
                    {row.url ? (
                      <a className='text-brand-light hover:underline' href={row.url} rel='noreferrer' target='_blank'>
                        {row.url}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className='py-3 pr-4'>{t(STATUS_KEYS[row.status] || 'statusPending')}</td>
                  <td className='py-3 text-xs text-white/50'>{row.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
