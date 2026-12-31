import { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { getCatalogSummary, listTools } from '@/db/queries';
import { ArrowRight, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { buildCatalogHref, parseSort, parseView, sortToOrder } from '@/lib/catalog';
import { getCategoryLabel, localizeCategoryTitles } from '@/lib/category-labels';
import { RevalidateHalfHour } from '@/lib/constants';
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
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/lib/ui-styles';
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
  const t = await getTranslations({ locale, namespace: 'Metadata.home' });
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

export const revalidate = RevalidateHalfHour;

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

  const categories = [...(summary.categories || [])].sort((a, b) => b.tool_count - a.tool_count);
  const tools = navigationList || [];
  const categoryTitles = localizeCategoryTitles(categories, locale);
  const morePages = [2, 3, 4].filter((page) => (page - 1) * 12 < summary.totalTools);
  const faqEntries = buildFaqEntries((key) => faqT(key));
  const jsonLd = jsonLdGraph([websiteJsonLd(t('subTitle')), organizationJsonLd(), faqJsonLd(faqEntries)]);

  return (
    <div className='w-full'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <section className='border-b border-white/[0.08] px-4 pb-10 pt-12 lg:px-6 lg:pb-14 lg:pt-16'>
        <div className='mx-auto flex max-w-3xl flex-col items-center text-center'>
          <h1 className='text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl'>{t('title')}</h1>
          <SearchForm size='lg' className='mt-6 max-w-2xl' />
        </div>
      </section>

      <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
        <div className='grid grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:py-12'>
          <section className='min-w-0' aria-label={catalogT('latestTools')}>
            <div className='flex items-center justify-between gap-3'>
              <h2 className='text-xl font-bold text-white'>{catalogT('latestTools')}</h2>
              <Link className='text-sm text-white/60 hover:text-white' href='/category'>
                {catalogT('viewAllCategories')}
              </Link>
            </div>
            <ToolToolbar className='mt-4' currentPath='/' firstPagePath='/' sort={sort} view={view} />
            <div className='mt-5'>
              <WebNavCardList categoryTitles={categoryTitles} dataList={tools} view={view} />
            </div>
            {categories.length > 0 && (
              <section className='mt-12' aria-label={catalogT('browseCategories')}>
                <div className='flex items-center justify-between gap-3'>
                  <h2 className='text-lg font-semibold text-white'>{catalogT('browseCategories')}</h2>
                  <Link className='text-sm text-white/60 transition-colors hover:text-white' href='/category'>
                    {catalogT('viewAllCategories')}
                  </Link>
                </div>
                <TagList
                  className='mt-4 flex-wrap lg:justify-start'
                  data={categories.slice(0, 12).map((item) => ({
                    id: String(item.id),
                    name: getCategoryLabel(item.name, item.title, locale),
                    href: `/category/${item.name}`,
                  }))}
                />
              </section>
            )}
            <div className='mt-10 flex flex-wrap items-center justify-center gap-3'>
              <Link className={PRIMARY_BUTTON} href={buildCatalogHref('/explore', { sort, view })}>
                {t('exploreMore')}
                <ArrowRight className='size-4' aria-hidden='true' />
              </Link>
              {morePages.map((page) => (
                <Link
                  aria-label={`Page ${page}`}
                  className={`${SECONDARY_BUTTON} w-11 px-0`}
                  href={buildCatalogHref(`/explore/page/${page}`, { sort, view })}
                  key={page}
                >
                  {page}
                </Link>
              ))}
            </div>
          </section>

          <aside className='min-w-0'>
            {topRatedTools.length > 0 && (
              <section aria-label={catalogT('topRated')}>
                <h2 className='flex items-center gap-2 text-sm font-semibold text-white'>
                  <Star className='size-4 fill-amber-400 text-amber-400' aria-hidden='true' />
                  {catalogT('topRated')}
                </h2>
                <ol className='mt-3 flex flex-col gap-2'>
                  {topRatedTools.map((tool, index) => (
                    <li className='flex items-center gap-2.5' key={tool.id}>
                      <span className='w-4 shrink-0 text-xs text-white/40'>{index + 1}</span>
                      <CoverImage
                        className='size-9 shrink-0 rounded-lg'
                        src={tool.thumbnail_url || ''}
                        title={tool.title}
                      />
                      <Link
                        className='block min-w-0 flex-1 truncate text-sm text-white/80 hover:text-white'
                        href={toolPath(tool.name)}
                        title={tool.title}
                      >
                        {tool.title}
                      </Link>
                      {tool.star_rating > 0 && <span className='text-xs text-white/45'>{tool.star_rating}</span>}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <div className='mt-8'>
              <h2 className='text-sm font-semibold text-white'>{t('bestGuides')}</h2>
              <IntentLinks className='mt-3 flex-col items-start gap-2' limit={8} locale={locale} />
              <Link className={`${SECONDARY_BUTTON} mt-4 w-full`} href='/submit'>
                {catalogT('submitAction')}
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <Faq />
      <ScrollToTop />
    </div>
  );
}
