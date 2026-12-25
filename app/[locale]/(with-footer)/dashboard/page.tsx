import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import getDatabase from '@/db/d1';
import { getTranslations } from 'next-intl/server';

import { listUserSubmissions } from '@/lib/auth/db';
import getCurrentUser from '@/lib/auth/session';
import { siteUrlFor, socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.dashboard' });
  const title = t('title');
  const description = t('description');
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
      <header className='border-b border-white/10 pb-6'>
        <h1 className='text-2xl font-bold tracking-tight text-white'>{t('title')}</h1>
        <p className='mt-1 text-xs text-white/45'>{user.display_name || user.email || 'Google account'}</p>
      </header>

      {submissions.length === 0 ? (
        <p className='mt-10 rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-white/55'>
          {t('empty')}
        </p>
      ) : (
        <div className='mt-6'>
          <ul className='divide-y divide-white/[0.08] border-t border-white/[0.08] sm:hidden'>
            {submissions.map((row) => (
              <li className='py-3' key={row.id}>
                <div className='flex items-center justify-between gap-2'>
                  <span className='truncate text-sm font-medium text-white'>{row.name || `#${row.id}`}</span>
                  <span className='shrink-0 text-xs text-white/55'>
                    {t(STATUS_KEYS[row.status] || 'statusPending')}
                  </span>
                </div>
                {row.url && (
                  <a
                    className='mt-1 block truncate text-xs text-white/55 hover:text-white'
                    href={row.url}
                    rel='noreferrer'
                    target='_blank'
                  >
                    {row.url}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <table className='hidden w-full border-collapse text-left text-sm sm:table'>
            <thead>
              <tr className='border-b border-white/[0.08] text-xs uppercase tracking-wider text-white/50'>
                <th className='py-3 pr-4'>{t('tool')}</th>
                <th className='py-3 pr-4'>{t('url')}</th>
                <th className='py-3 pr-4'>{t('status')}</th>
                <th className='py-3'>{t('submittedAt')}</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((row) => (
                <tr className='border-b border-white/[0.06] text-white/80' key={row.id}>
                  <td className='py-3 pr-4 font-medium text-white'>{row.name || `#${row.id}`}</td>
                  <td className='max-w-xs truncate py-3 pr-4'>
                    {row.url ? (
                      <a className='hover:underline' href={row.url} rel='noreferrer' target='_blank'>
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
