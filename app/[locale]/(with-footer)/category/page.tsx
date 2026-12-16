import type { Metadata } from 'next';
import { countTools, listCategoriesWithCounts } from '@/db/queries';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { getCategoryLabel } from '@/lib/category-labels';
import { RevalidateOneHour } from '@/lib/constants';
import { buildFaqEntries } from '@/lib/faq';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  getHtmlLang,
  jsonLdGraph,
  languageAlternates,
  localizedUrl,
  organizationJsonLd,
  safeJsonLd,
  socialMetadata,
  websiteJsonLd,
} from '@/lib/seo';
import CategoryIcon from '@/components/CategoryIcon';
import ExploreBreadcrumb from '@/components/explore/ExploreBreadcrumb';
import Faq from '@/components/Faq';
import { Link } from '@/app/navigation';

export const revalidate = RevalidateOneHour * 6;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'Metadata.categories' });
  const title = t('title');
  const description = t('description');
  const path = '/category';
  return {
    title: { absolute: title },
    description,
    alternates: languageAlternates(params.locale, path),
    ...socialMetadata({ locale: params.locale, path, title, description }),
  };
}

export default async function CategoriesPage({ params }: { params: { locale: string } }) {
  const t = await getTranslations({ locale: params.locale, namespace: 'Catalog' });
  const categoryT = await getTranslations({ locale: params.locale, namespace: 'Category' });
  const faqT = await getTranslations({ locale: params.locale, namespace: 'Faq' });
  const [categories, totalTools] = await Promise.all([listCategoriesWithCounts(), countTools()]);
  const list = categories || [];
  const categoriesLabel = t('categories');
  const jsonLd = jsonLdGraph([
    websiteJsonLd(params.locale, t('browseCategoriesSub')),
    organizationJsonLd(),
    {
      '@type': 'CollectionPage',
      name: t('browseCategories'),
      description: t('browseCategoriesSub'),
      url: localizedUrl(params.locale, '/category'),
      inLanguage: getHtmlLang(params.locale),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.map((category, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: getCategoryLabel(category.name, category.title, params.locale),
          url: localizedUrl(params.locale, `/category/${category.name}`),
        })),
      },
    },
    breadcrumbJsonLd([
      { name: categoryT('home'), url: localizedUrl(params.locale) },
      { name: categoriesLabel, url: localizedUrl(params.locale, '/category') },
    ]),
    faqJsonLd(buildFaqEntries((key) => faqT(key))),
  ]);

  return (
    <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <div className='py-8 lg:py-12'>
        <ExploreBreadcrumb
          linkList={[
            { href: '/', title: categoryT('home') },
            { title: categoriesLabel, isLast: true },
          ]}
        />
        <header className='mt-6 flex flex-col gap-4'>
          <span className='inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-white/70'>
            <LayoutGrid className='size-3.5 text-brand-light' aria-hidden='true' />
            {t('categoryTools', { count: totalTools })}
          </span>
          <h1 className='text-gradient text-3xl font-bold tracking-tight lg:text-5xl'>{t('browseCategories')}</h1>
          <p className='max-w-2xl text-sm leading-7 text-white/60 lg:text-base'>{t('browseCategoriesSub')}</p>
        </header>

        <ul className='mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4'>
          {list.map((category) => {
            const label = getCategoryLabel(category.name, category.title, params.locale);
            return (
              <li key={category.id}>
                <Link
                  href={`/category/${category.name}`}
                  title={label}
                  className='card-surface group flex h-full items-center gap-3.5 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:hover:translate-y-0'
                >
                  <CategoryIcon label={`${category.name} ${label}`} className='size-11 shrink-0' />
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate text-sm font-semibold text-white transition-colors group-hover:text-brand-light lg:text-base'>
                      {label}
                    </span>
                    <span className='mt-1 block text-xs text-white/60'>
                      {t('categoryTools', { count: category.tool_count })}
                    </span>
                  </span>
                  <ArrowRight
                    className='size-4 shrink-0 text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-brand-light motion-reduce:transform-none'
                    aria-hidden='true'
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <Faq />
    </div>
  );
}
