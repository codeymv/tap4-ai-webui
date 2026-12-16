/* eslint-disable react/jsx-props-no-spreading */
import { WebNavigation } from '@/db/types';
import { useLocale, useTranslations } from 'next-intl';

import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import CategoryIcon from '@/components/CategoryIcon';
import Empty from '@/components/Empty';
import ExploreBreadcrumb from '@/components/explore/ExploreBreadcrumb';
import BasePagination from '@/components/page/BasePagination';
import WebNavCardList from '@/components/webNav/WebNavCardList';
import { Link } from '@/app/navigation';

export default function Content({
  headerTitle,
  navigationList,
  currentPage,
  total,
  pageSize,
  route,
  categoryTitles,
}: {
  headerTitle: string;
  navigationList: WebNavigation[];
  currentPage: number;
  total: number;
  pageSize: number;
  route: string;
  categoryTitles?: Record<string, string>;
}) {
  const t = useTranslations('Category');
  const locale = getIntentLocale(useLocale());
  const categoryCode = route.split('/').filter(Boolean).at(-1);
  const relatedIntents = intentPages.filter(({ category }) => category === categoryCode);

  return (
    <>
      <div className='flex flex-col gap-5 py-8 lg:py-12'>
        <ExploreBreadcrumb
          linkList={[
            {
              href: '/',
              title: t('home'),
            },
            {
              title: headerTitle,
              isLast: true,
            },
          ]}
        />
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-4'>
            <CategoryIcon label={headerTitle} className='size-14 rounded-2xl' iconClassName='size-7' />
            <div>
              <h1 className='text-gradient text-3xl font-bold tracking-tight lg:text-5xl'>{headerTitle}</h1>
              <p className='mt-2 text-sm text-white/60'>{t('toolsCount', { count: total })}</p>
            </div>
          </div>
        </div>
        {relatedIntents.length > 0 && (
          <nav className='flex flex-wrap items-center gap-2' aria-label={t('relatedGuides')}>
            <span className='mr-1 text-xs font-medium uppercase tracking-wider text-white/60'>
              {t('relatedGuides')}
            </span>
            {relatedIntents.map((intent) => (
              <Link
                key={intent.slug}
                href={`/best/${intent.slug}`}
                className='rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/65 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white'
              >
                {intent.labels[locale]}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <div className='pb-4'>
        {navigationList && !!navigationList?.length ? (
          <>
            <WebNavCardList dataList={navigationList} categoryTitles={categoryTitles} />
            <div className='my-8 flex items-center justify-center lg:my-12'>
              <BasePagination
                currentPage={currentPage}
                total={total}
                pageSize={pageSize}
                route={route}
                subRoute='/page'
              />
            </div>
          </>
        ) : (
          <div className='card-surface mb-5 rounded-2xl py-16'>
            <Empty title={t('empty')} />
          </div>
        )}
      </div>
    </>
  );
}
