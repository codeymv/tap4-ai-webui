/* eslint-disable react/jsx-props-no-spreading */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategory, listTools } from '@/db/queries';

import { getCategoryLabel } from '@/lib/category-labels';
import detailCopy from '@/lib/detail-copy';
import { getIntentLocale, getIntentPage, intentCopy, interpolate } from '@/lib/intent-pages';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  getHtmlLang,
  itemListJsonLd,
  jsonLdGraph,
  languageAlternates,
  localizedUrl,
  safeJsonLd,
  socialMetadata,
} from '@/lib/seo';
import WebNavCardList from '@/components/webNav/WebNavCardList';

export const dynamic = 'force-dynamic';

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
    alternates: languageAlternates(params.locale, path),
    ...socialMetadata({ locale: params.locale, path, title, description }),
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
      url: localizedUrl(params.locale, path),
      inLanguage: getHtmlLang(params.locale),
      mainEntity: itemListJsonLd(tools || [], params.locale),
    },
    breadcrumbJsonLd([
      { name: homeLabel, url: localizedUrl(params.locale) },
      { name: categoryTitle, url: localizedUrl(params.locale, `/category/${page.category}`) },
      { name: title, url: localizedUrl(params.locale, path) },
    ]),
    faqJsonLd(copy.faq.map(([question, answer]) => ({ question, answers: [answer] }))),
  ]);

  return (
    <main className='mx-auto w-full max-w-pc px-4 py-10 lg:px-6 lg:py-16'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <header className='mx-auto flex max-w-3xl flex-col items-center gap-4 text-center'>
        <h1 className='text-gradient text-balance text-3xl font-bold tracking-tight lg:text-5xl'>{title}</h1>
        <p className='text-sm leading-7 text-white/60 lg:text-base'>{copy.intro}</p>
        <p className='text-sm leading-7 text-white/60'>{copy.catalogNote}</p>
      </header>

      {tools?.length ? (
        <section className='mt-12' aria-label={name}>
          <WebNavCardList dataList={tools} categoryTitles={categoryTitles} />
        </section>
      ) : (
        <p className='mt-10 text-center text-white/60'>{copy.empty}</p>
      )}

      <section className='glass-panel mx-auto mt-14 max-w-3xl rounded-2xl p-6 lg:p-8'>
        <h2 className='text-2xl font-semibold text-white'>{copy.faqTitle}</h2>
        <div className='mt-6 space-y-6'>
          {copy.faq.map(([question, answer]) => (
            <div key={question}>
              <h3 className='font-semibold text-white'>{question}</h3>
              <p className='mt-1.5 text-sm leading-6 text-white/55'>{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
