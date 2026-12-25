import { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { getCatalogSummary, listTools } from '@/db/queries';
import { ArrowRight, Plus, Sparkles, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { parseSort, parseView, sortToOrder } from '@/lib/catalog';
import { getCategoryLabel, localizeCategoryTitles } from '@/lib/category-labels';
import { RevalidateOneHour } from '@/lib/constants';
import { buildFaqEntries } from '@/lib/faq';
import {
  faqJsonLd,
  jsonLdGraph,
  organizationJsonLd,
  safeJsonLd,
  siteUrlFor,
  socialMetadata,
  websiteJsonLd,
} from '@/lib/seo';
import toolPath from '@/lib/tool-path';
import { formatCategoryLabel } from '@/lib/utils';
import CategoryIcon from '@/components/CategoryIcon';
import Faq from '@/components/Faq';
import SearchForm from '@/components/home/SearchForm';
import CoverImage from '@/components/image/CoverImage';
import IntentLinks from '@/components/seo/IntentLinks';
import ToolToolbar from '@/components/webNav/ToolToolbar';
import WebNavCardList from '@/components/webNav/WebNavCardList';
import { Link } from '@/app/navigation';

import { TagList } from './Tag';

const ScrollToTop = dynamic(() => import('@/components/page/ScrollToTop'), { ssr: false });

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: 'Metadata.home',
  });

  const title = t('title');
  const description = t('description');

  return {
    title: { absolute: title },
    description,
    keywords: t('keywords'),
    alternates: { canonical: siteUrlFor('') },
    ...socialMetadata({ path: '', title, description }),
  };
}

export const revalidate = RevalidateOneHour;

export default async function Page({
  params: { locale },
  searchParams,
}: {
  params: { locale: string };
  searchParams?: { sort?: string; view?: string };
}) {
  const t = await getTranslations({ locale, namespace: 'Home' });
  const catalogT = await getTranslations({ locale, namespace: 'Catalog' });
  const faqT = await getTranslations({ locale, namespace: 'Faq' });
  const sort = parseSort(searchParams?.sort);
  const view = parseView(searchParams?.view, 'grid');

  const [summary, navigationList, topRatedTools] = await Promise.all([
    getCatalogSummary(),
    listTools({ limit: 12, order: sortToOrder(sort) }),
    listTools({ limit: 5, order: 'rating_desc' }),
  ]);

  const categories = summary.categories || [];
  const { totalTools } = summary;
  const tools = navigationList || [];
  const categoryTitles = localizeCategoryTitles(categories, locale);
  const faqEntries = buildFaqEntries((key) => faqT(key));
  const jsonLd = jsonLdGraph([websiteJsonLd(t('subTitle')), organizationJsonLd(), faqJsonLd(faqEntries)]);

  return (
    <div className='relative w-full'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <section className='relative overflow-hidden border-b border-white/[0.05]'>
        <div className='bg-grid mask-fade-b pointer-events-none absolute inset-0 opacity-60' />
        <div className='pointer-events-none absolute -top-48 left-1/2 h-[460px] w-[760px] -translate-x-1/2 rounded-full bg-brand/25 blur-[120px]' />
        <div className='pointer-events-none absolute right-[8%] top-24 size-64 rounded-full bg-brand-cyan/10 blur-[100px]' />
        <div className='relative mx-auto flex max-w-pc flex-col items-center px-4 pb-14 pt-14 text-center lg:px-6 lg:pb-20 lg:pt-24'>
          <span className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white/70 backdrop-blur-xl'>
            <Sparkles className='size-3.5 text-brand-light' />
            {t('heroBadge')}
          </span>
          <h1 className='text-gradient mt-6 max-w-4xl text-balance text-3xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl'>
            {t('title')}
          </h1>
          <p className='mt-5 max-w-2xl text-balance text-sm leading-7 text-white/55 lg:text-base'>{t('subTitle')}</p>
          <SearchForm size='lg' className='mt-8 max-w-2xl' />
          <div className='mt-6 w-full max-w-4xl'>
            <TagList
              data={categories.slice(0, 8).map((item) => ({
                id: String(item.id),
                name: getCategoryLabel(item.name, item.title, locale),
                href: `/category/${item.name}`,
              }))}
            />
          </div>
          <dl className='mt-10 grid w-full max-w-2xl grid-cols-3 gap-2 sm:gap-3 lg:mt-14 lg:gap-4'>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statTools')}
              </dt>
              <dd className='order-1 break-words text-center text-base font-bold leading-tight text-white sm:text-2xl lg:text-3xl'>
                {totalTools}+
              </dd>
            </div>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statCategories')}
              </dt>
              <dd className='order-1 break-words text-center text-base font-bold leading-tight text-white sm:text-2xl lg:text-3xl'>
                {categories.length}
              </dd>
            </div>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statFrequency')}
              </dt>
              <dd className='order-1 max-w-full break-words bg-gradient-to-r from-brand-light to-brand-cyan bg-clip-text text-center text-base font-bold leading-tight text-transparent sm:text-2xl lg:text-3xl'>
                {t('statDaily')}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
        {categories.length > 0 && (
          <section className='pt-14 lg:pt-20' aria-labelledby='browse-categories'>
            <div className='flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between'>
              <div>
                <h2 id='browse-categories' className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
                  {t('browseCategories')}
                </h2>
                <p className='mt-2 text-sm text-white/60'>{t('browseCategoriesSub')}</p>
              </div>
              <Link
                href='/category'
                className='inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
              >
                {catalogT('viewAllCategories')}
                <ArrowRight className='size-4' aria-hidden='true' />
              </Link>
            </div>
            <div className='mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4'>
              {categories.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  href={`/category/${item.name}`}
                  title={getCategoryLabel(item.name, item.title, locale)}
                  className='card-surface group flex items-center gap-3 rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:hover:translate-y-0 lg:p-4'
                >
                  <CategoryIcon label={`${item.name} ${item.title}`} className='size-9 sm:size-10' />
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate text-xs font-medium leading-snug text-white/85 transition-colors group-hover:text-white sm:text-sm'>
                      {getCategoryLabel(item.name, item.title, locale)}
                    </span>
                    <span className='mt-0.5 block text-[11px] text-white/55'>
                      {catalogT('categoryTools', { count: item.tool_count })}
                    </span>
                  </span>
                  <ArrowRight className='hidden size-4 shrink-0 text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-brand-light sm:block' />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className='pt-12 lg:pt-16' aria-labelledby='best-guides'>
          <div className='text-center'>
            <h2 id='best-guides' className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
              {t('bestGuides')}
            </h2>
            <p className='mt-2 text-sm text-white/60'>{t('browseCategoriesSub')}</p>
          </div>
          <IntentLinks locale={locale} className='mx-auto mt-6 max-w-5xl' />
        </section>

        <div className='grid grid-cols-1 gap-8 pb-4 pt-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:pt-20'>
          <section className='min-w-0' aria-labelledby='ai-tools-list'>
            <div>
              <h2 id='ai-tools-list' className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
                {catalogT('latestTools')}
              </h2>
              <p className='mt-2 text-sm text-white/60'>{catalogT('latestToolsSub')}</p>
            </div>
            <ToolToolbar sort={sort} view={view} currentPath='/' firstPagePath='/' className='mt-5' />
            <div className='mt-6'>
              <WebNavCardList dataList={tools} categoryTitles={categoryTitles} view={view} />
            </div>
            <div className='mt-10 flex justify-center'>
              <Link
                href='/explore'
                className='inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-6 py-3 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D]'
              >
                {t('exploreMore')}
                <ArrowRight className='size-4' aria-hidden='true' />
              </Link>
            </div>
          </section>

          <aside className='flex min-w-0 flex-col gap-5' aria-label={catalogT('categories')}>
            {topRatedTools.length > 0 && (
              <section className='card-surface rounded-2xl p-5'>
                <div className='flex items-center gap-2'>
                  <Star className='size-4 fill-amber-400 text-amber-400' aria-hidden='true' />
                  <h2 className='text-base font-semibold text-white'>{catalogT('topRated')}</h2>
                </div>
                <p className='mt-1.5 text-xs leading-5 text-white/55'>{catalogT('topRatedSub')}</p>
                <ol className='mt-4 flex flex-col gap-3'>
                  {topRatedTools.map((tool, index) => (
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
                        <span className='mt-0.5 flex items-center gap-2 text-[11px] text-white/55'>
                          <span className='truncate'>
                            {categoryTitles[tool.category_name] || formatCategoryLabel(tool.category_name)}
                          </span>
                          {tool.star_rating > 0 && (
                            <span className='inline-flex shrink-0 items-center gap-0.5 text-amber-300'>
                              <Star className='size-2.5 fill-current' aria-hidden='true' />
                              {tool.star_rating}
                            </span>
                          )}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {categories.length > 0 && (
              <section className='card-surface rounded-2xl p-5'>
                <h2 className='text-base font-semibold text-white'>{catalogT('categories')}</h2>
                <ul className='mt-4 flex flex-col gap-1.5'>
                  {categories.slice(0, 8).map((item) => (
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
      </div>

      <Faq />
      <ScrollToTop />
    </div>
  );
}
