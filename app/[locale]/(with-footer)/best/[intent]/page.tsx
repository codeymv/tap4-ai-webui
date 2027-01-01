/* eslint-disable react/jsx-props-no-spreading */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategory, listTools } from '@/db/queries';

import { getCategoryLabel } from '@/lib/category-labels';
import { RevalidateHalfHour } from '@/lib/constants';
import detailCopy from '@/lib/detail-copy';
import { getIntentLocale, getIntentPage, intentCopy, interpolate } from '@/lib/intent-pages';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  itemListJsonLd,
  jsonLdGraph,
  safeJsonLd,
  siteUrlFor,
  socialMetadata,
} from '@/lib/seo';
import WebNavCardList from '@/components/webNav/WebNavCardList';

export const revalidate = RevalidateHalfHour;

export async function generateMetadata({ params }: { params: { locale: string; intent: string } }): Promise<Metadata> {
  const page = getIntentPage(params.intent);
  if (!page) notFound();

  const locale = getIntentLocale(params.locale);
  const name = page.labels[locale];
  const title = interpolate(intentCopy[locale].title, name);
  const description = interpolate(intentCopy[locale].description, name);
  const path = `/best/${page.slug}`;

  return {
    title,
    description,
    alternates: { canonical: siteUrlFor(path) },
    ...socialMetadata({ path, title, description }),
  };
}

export default async function IntentPage({ params }: { params: { locale: string; intent: string } }) {
  const page = getIntentPage(params.intent);
  if (!page) notFound();

  const locale = getIntentLocale(params.locale);
  const copy = intentCopy[locale];
  const homeLabel = detailCopy[locale].breadcrumbHome;
  const name = page.labels[locale];
  const title = interpolate(copy.title, name);
  const description = interpolate(copy.description, name);
  const [tools, category] = await Promise.all([
    listTools({ category: page.category, limit: 12, order: 'collection_time_desc' }),
    getCategory(page.category),
  ]);
  const categoryTitle = getCategoryLabel(page.category, category?.title, params.locale);
  const categoryTitles = {
    [page.category]: categoryTitle,
  };
  const path = `/best/${page.slug}`;
  const jsonLd = jsonLdGraph([
    {
      '@type': 'CollectionPage',
      name: title,
      description,
      url: siteUrlFor(path),
      inLanguage: 'en',
      mainEntity: itemListJsonLd(tools || []),
    },
    breadcrumbJsonLd([
      { name: homeLabel, url: siteUrlFor() },
      { name: categoryTitle, url: siteUrlFor(`/category/${page.category}`) },
      { name: title, url: siteUrlFor(path) },
    ]),
    faqJsonLd(copy.faq.map(([question, answer]) => ({ question, answers: [answer] }))),
  ]);

  return (
    <main className='mx-auto w-full max-w-pc px-4 py-10 lg:px-6 lg:py-16'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <h1 className='text-3xl font-bold tracking-tight text-white'>{title}</h1>

      {tools?.length ? (
        <section className='mt-8' aria-label={name}>
          <WebNavCardList dataList={tools} categoryTitles={categoryTitles} />
        </section>
      ) : (
        <p className='mt-10 text-center text-sm text-white/60'>{copy.empty}</p>
      )}
    </main>
  );
}
