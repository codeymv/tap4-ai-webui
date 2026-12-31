import dynamic from 'next/dynamic';
import { countSearchTools, getCatalogSummary } from '@/db/queries';
import type { WebNavigation } from '@/db/types';
import { getTranslations } from 'next-intl/server';

import { getCategoryLabel } from '@/lib/category-labels';
import { InfoPageSize } from '@/lib/constants';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import Empty from '@/components/Empty';
import Faq from '@/components/Faq';
import BasePagination from '@/components/page/BasePagination';
import WebNavCardList from '@/components/webNav/WebNavCardList';
import { Link } from '@/app/navigation';

import { TagList } from '../../Tag';

const ScrollToTop = dynamic(() => import('@/components/page/ScrollToTop'), { ssr: false });

export default async function Results({
  locale,
  query,
  currentPage,
  dataList,
}: {
  locale: string;
  query: string;
  currentPage: number;
  dataList: WebNavigation[];
}) {
  const t = await getTranslations({ locale, namespace: 'Home' });
  const catalogT = await getTranslations({ locale, namespace: 'Catalog' });
  const intentLocale = getIntentLocale(locale);
  const { categories } = await getCatalogSummary();
  const total = query ? await countSearchTools(query) : 0;
  const categoryList = [...(categories || [])].sort((a, b) => b.tool_count - a.tool_count);
  const categoryTitles = Object.fromEntries(
    (categories || []).map((item) => [item.name, getCategoryLabel(item.name, item.title, locale)]),
  );

  const basePath = `/query/${encodeURIComponent(query)}`;
  const resultCategories = new Set(dataList.map((item) => item.category_name));
  const relatedIntents = intentPages
    .filter(({ category }) => resultCategories.has(category))
    .slice(0, 4)
    .map((intent) => ({ href: `/best/${intent.slug}`, label: intent.labels[intentLocale] }));
  const relatedQueries = dataList
    .slice(0, 4)
    .map((tool) => tool.title)
    .filter((title) => title && title.toLowerCase() !== query.toLowerCase())
    .map((title) => ({ href: `/query/${encodeURIComponent(title)}`, label: title }));
  const relatedSearches = Array.from(
    new Map([...relatedIntents, ...relatedQueries].map((item) => [item.href, item])).values(),
  );
  const chipClassName =
    'inline-flex h-8 max-w-full items-center rounded-lg px-3 text-xs text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50';

  return (
    <>
      {categoryList.length > 0 && (
        <div className='mt-8'>
          <TagList
            className='flex-wrap lg:justify-start'
            data={[
              ...categoryList.slice(0, 10).map((item) => ({
                id: String(item.id),
                name: getCategoryLabel(item.name, item.title, locale),
                href: `/category/${item.name}`,
              })),
              { id: 'all', name: catalogT('viewAllCategories'), href: '/category' },
            ]}
          />
        </div>
      )}
      <section className='mt-8 flex flex-col gap-6 pb-6'>
        <h2 className='text-xl font-bold tracking-tight text-white lg:text-2xl'>
          {t('result')}
          <span className='ml-2 text-sm font-normal text-white/60'>({total})</span>
        </h2>
        {dataList.length > 0 ? (
          <WebNavCardList dataList={dataList} categoryTitles={categoryTitles} />
        ) : (
          <div className='rounded-xl border border-white/[0.08] bg-white/[0.02] py-16'>
            <Empty title={t('empty')} />
          </div>
        )}
        {total > InfoPageSize && (
          <div className='my-2 flex justify-center'>
            <BasePagination
              currentPage={currentPage}
              pageSize={InfoPageSize}
              total={total}
              route={basePath}
              subRoute='/page'
              searchParamsKeys={[]}
            />
          </div>
        )}
        {relatedSearches.length > 0 && (
          <nav
            className='mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-6'
            aria-label={t('bestGuides')}
          >
            <span className='mr-1 text-xs font-medium text-white/60'>{t('bestGuides')}</span>
            {relatedSearches.map((item) => (
              <Link className={chipClassName} href={item.href} key={item.href}>
                <span className='truncate'>{item.label}</span>
              </Link>
            ))}
          </nav>
        )}
      </section>
      <div className='border-t border-white/[0.06]'>
        <Faq />
      </div>
      <ScrollToTop />
    </>
  );
}
