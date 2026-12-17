/* eslint-disable react/jsx-props-no-spreading */
import { CategoryWithCount } from '@/db/queries';
import { WebNavigation } from '@/db/types';
import { ArrowRight, Plus, Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { buildCatalogHref, ToolSort, ToolView } from '@/lib/catalog';
import { getCategoryLabel } from '@/lib/category-labels';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import toolPath from '@/lib/tool-path';
import { cn } from '@/lib/utils';
import CategoryIcon from '@/components/CategoryIcon';
import Empty from '@/components/Empty';
import ExploreBreadcrumb from '@/components/explore/ExploreBreadcrumb';
import CoverImage from '@/components/image/CoverImage';
import BasePagination from '@/components/page/BasePagination';
import ToolToolbar from '@/components/webNav/ToolToolbar';
import WebNavCardList from '@/components/webNav/WebNavCardList';
import { Link } from '@/app/navigation';

export default function Content({
  headerTitle,
  intro,
  navigationList,
  currentPage,
  total,
  pageSize,
  route,
  categoryTitles,
  sort,
  view,
  activeTag,
  tags = [],
  relatedCategories = [],
  sidebarTools = [],
}: {
  headerTitle: string;
  intro?: string;
  navigationList: WebNavigation[];
  currentPage: number;
  total: number;
  pageSize: number;
  route: string;
  categoryTitles?: Record<string, string>;
  sort: ToolSort;
  view: ToolView;
  activeTag?: string;
  tags?: { name: string; count: number }[];
  relatedCategories?: CategoryWithCount[];
  sidebarTools?: WebNavigation[];
}) {
  const t = useTranslations('Category');
  const catalogT = useTranslations('Catalog');
  const locale = getIntentLocale(useLocale());
  const categoryCode = route.split('/').filter(Boolean).at(-1) || '';
  const relatedIntents = intentPages.filter(({ category }) => category === categoryCode);
  const currentPath = currentPage > 1 ? `${route}/page/${currentPage}` : route;
  const normalizedActiveTag = activeTag?.toLowerCase();
  const tagOptions =
    activeTag && !tags.some((tag) => tag.name.toLowerCase() === normalizedActiveTag)
      ? [{ name: activeTag, count: 0 }, ...tags]
      : tags;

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
              href: '/category',
              title: catalogT('categories'),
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
        {intro && <p className='max-w-3xl text-sm leading-7 text-white/60'>{intro}</p>}
        {relatedIntents.length > 0 && (
          <nav className='flex flex-wrap items-center gap-2' aria-label={t('relatedGuides')}>
            <span className='mr-1 text-xs font-medium uppercase tracking-wider text-white/60'>
              {t('relatedGuides')}
            </span>
            {relatedIntents.map((intent) => (
              <Link
                key={intent.slug}
                href={`/best/${intent.slug}`}
                className='rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/65 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
              >
                {intent.labels[locale]}
              </Link>
            ))}
          </nav>
        )}
        {tagOptions.length > 0 && (
          <div className='flex flex-col gap-2'>
            <span className='text-xs font-medium uppercase tracking-wider text-white/60'>
              {catalogT('filterByTag')}
            </span>
            <ul className='no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible'>
              <li className='shrink-0'>
                <Link
                  href={buildCatalogHref(route, { sort, view })}
                  aria-current={!activeTag ? 'true' : undefined}
                  className={cn(
                    'inline-flex h-8 items-center rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                    !activeTag
                      ? 'border-brand/40 bg-brand/20 text-white shadow-glow'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/65 hover:border-brand/40 hover:text-white',
                  )}
                >
                  {catalogT('allTags')}
                </Link>
              </li>
              {tagOptions.map((tag) => {
                const active = activeTag?.toLowerCase() === tag.name.toLowerCase();
                return (
                  <li key={tag.name} className='shrink-0'>
                    <Link
                      href={buildCatalogHref(route, { sort, view, tag: tag.name })}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                        active
                          ? 'border-brand/40 bg-brand/20 text-white shadow-glow'
                          : 'border-white/[0.08] bg-white/[0.04] text-white/65 hover:border-brand/40 hover:text-white',
                      )}
                    >
                      {tag.name}
                      {tag.count > 0 && <span className='text-[10px] text-white/45'>{tag.count}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className='grid grid-cols-1 gap-8 pb-4 lg:grid-cols-[minmax(0,1fr)_300px]'>
        <div className='min-w-0'>
          <ToolToolbar
            sort={sort}
            view={view}
            tag={activeTag}
            currentPath={currentPath}
            firstPagePath={route}
            className='mb-6'
          />
          {navigationList && !!navigationList?.length ? (
            <>
              <WebNavCardList dataList={navigationList} categoryTitles={categoryTitles} view={view} expandable />
              <div className='my-8 flex items-center justify-center lg:my-12'>
                <BasePagination
                  currentPage={currentPage}
                  total={total}
                  pageSize={pageSize}
                  route={route}
                  subRoute='/page'
                  searchParamsKeys={['sort', 'view', 'tag']}
                />
              </div>
            </>
          ) : (
            <div className='card-surface mb-5 flex flex-col items-center gap-4 rounded-2xl py-16'>
              <Empty title={activeTag ? catalogT('noTools') : t('empty')} />
              {activeTag && (
                <Link
                  href={buildCatalogHref(route, { sort, view })}
                  className='inline-flex h-9 items-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-white/75 transition-colors hover:border-brand/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
                >
                  {catalogT('clearFilter')}
                </Link>
              )}
            </div>
          )}
        </div>

        <aside className='flex min-w-0 flex-col gap-5' aria-label={catalogT('relatedCategories')}>
          {sidebarTools.length > 0 && (
            <section className='card-surface rounded-2xl p-5'>
              <div className='flex items-center gap-2'>
                <Star className='size-4 fill-amber-400 text-amber-400' aria-hidden='true' />
                <h2 className='text-base font-semibold leading-snug text-white'>
                  {catalogT('topRatedIn', { category: headerTitle })}
                </h2>
              </div>
              <ol className='mt-4 flex flex-col gap-3'>
                {sidebarTools.map((tool, index) => (
                  <li key={tool.id} className='group relative flex items-center gap-3'>
                    <span className='flex size-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[11px] font-semibold text-white/60'>
                      {index + 1}
                    </span>
                    <CoverImage
                      compact
                      src={tool.thumbnail_url || ''}
                      title={tool.title}
                      className='size-10 shrink-0 rounded-lg border border-white/10'
                    />
                    <span className='min-w-0 flex-1'>
                      <Link
                        href={toolPath(tool.name)}
                        title={tool.title}
                        className='block truncate text-sm font-medium text-white/85 transition-colors after:absolute after:inset-0 hover:text-brand-light focus-visible:outline-none'
                      >
                        {tool.title}
                      </Link>
                      {tool.star_rating > 0 && (
                        <span className='mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-amber-300'>
                          <Star className='size-2.5 fill-current' aria-hidden='true' />
                          {tool.star_rating}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {relatedCategories.length > 0 && (
            <section className='card-surface rounded-2xl p-5'>
              <h2 className='text-base font-semibold text-white'>{catalogT('relatedCategories')}</h2>
              <ul className='mt-4 flex flex-col gap-1.5'>
                {relatedCategories.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/category/${item.name}`}
                      className='flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-white/70 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
                    >
                      <span className='truncate'>{getCategoryLabel(item.name, item.title, locale)}</span>
                      <span className='shrink-0 text-xs text-white/45'>{item.tool_count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href='/category'
                className='mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-light transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
              >
                {catalogT('viewAllCategories')}
                <ArrowRight className='size-3.5' aria-hidden='true' />
              </Link>
            </section>
          )}

          <section className='glass-panel relative overflow-hidden rounded-2xl p-5'>
            <div className='pointer-events-none absolute -right-10 -top-12 size-32 rounded-full bg-brand/25 blur-3xl' />
            <div className='relative'>
              <h2 className='text-base font-semibold text-white'>{catalogT('submitTitle')}</h2>
              <p className='mt-1.5 text-xs leading-5 text-white/60'>{catalogT('submitBody')}</p>
              <Link
                href='/submit'
                className='mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-4 text-xs font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D]'
              >
                <Plus className='size-3.5' aria-hidden='true' />
                {catalogT('submitAction')}
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
