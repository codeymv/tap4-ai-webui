/* eslint-disable react/jsx-props-no-spreading */
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategory, getToolByName, listTools } from '@/db/queries';
import { ArrowUpRight, Pencil, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { getCategoryLabel } from '@/lib/category-labels';
import { RevalidateHalfHour } from '@/lib/constants';
import detailCopy from '@/lib/detail-copy';
import { DetailSectionKey, parseDetailSections, SECTION_ANCHORS } from '@/lib/detail-sections';
import { CONTACT_US_EMAIL } from '@/lib/env';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import decodeRouteParam from '@/lib/route-param';
import { breadcrumbJsonLd, jsonLdGraph, organizationJsonLd, safeJsonLd, siteUrlFor, socialMetadata } from '@/lib/seo';
import toolPath from '@/lib/tool-path';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/lib/ui-styles';
import CoverImage from '@/components/image/CoverImage';
import MarkdownProse from '@/components/MarkdownProse';
import WebNavCardList from '@/components/webNav/WebNavCardList';
import { Link } from '@/app/navigation';

export const revalidate = RevalidateHalfHour;

export async function generateMetadata({
  params: { locale, websiteName },
}: {
  params: { locale: string; websiteName: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.ai' });
  const data = await getToolByName(decodeRouteParam(websiteName));

  if (!data) notFound();

  const title = `${data.title} | ${t('titleSubfix')}`;
  const path = toolPath(data.name);
  return {
    title: { absolute: title },
    description: data.content,
    alternates: { canonical: siteUrlFor(path) },
    ...socialMetadata({
      path,
      title,
      description: data.content,
      images: data.thumbnail_url ? [data.thumbnail_url] : undefined,
    }),
  };
}

export default async function Page({
  params: { locale, websiteName },
}: {
  params: { locale: string; websiteName: string };
}) {
  const t = await getTranslations({ locale, namespace: 'Startup.detail' });
  const catalogT = await getTranslations({ locale, namespace: 'Catalog' });
  const homeT = await getTranslations({ locale, namespace: 'Home' });
  const data = await getToolByName(decodeRouteParam(websiteName));
  if (!data) notFound();

  const tags =
    data.tag_name
      ?.split(',')
      .map((tag) => tag.trim())
      .filter(Boolean) || [];
  const [similarTools, category, ...taggedLists] = await Promise.all([
    listTools({
      category: data.category_name,
      excludeId: data.id,
      limit: 4,
      order: 'collection_time_desc',
    }),
    getCategory(data.category_name),
    ...tags.slice(0, 2).map((tag) =>
      listTools({
        tag,
        excludeId: data.id,
        excludeCategory: data.category_name,
        limit: 4,
        order: 'rating_desc',
      }),
    ),
  ]);
  const seenToolIds = new Set((similarTools || []).map((tool) => tool.id));
  const taggedTools = (taggedLists.find((list) => list.length > 0) || []).filter((tool) => !seenToolIds.has(tool.id));
  const relatedCategories = new Set([data.category_name, ...taggedTools.map((tool) => tool.category_name)]);
  const intentLocale = getIntentLocale(locale);
  const relatedIntents = intentPages
    .filter(({ category: intentCategory }) => relatedCategories.has(intentCategory))
    .slice(0, 4);
  const categoryTitle = getCategoryLabel(data.category_name, category?.title, locale);
  const categoryTitles = { [data.category_name]: categoryTitle };
  const copy = detailCopy[intentLocale];
  const dateLocales: Record<string, string> = { jp: 'ja-JP', cn: 'zh-CN', tw: 'zh-TW' };
  const dateLocale = dateLocales[locale] || locale;
  const catalogDate = data.collection_time
    ? new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium' }).format(new Date(data.collection_time))
    : null;
  const detailUrl = siteUrlFor(toolPath(data.name));
  const dateModified =
    data.collection_time && !Number.isNaN(new Date(data.collection_time).getTime())
      ? new Date(data.collection_time).toISOString()
      : undefined;
  const organization = organizationJsonLd();
  const jsonLd = jsonLdGraph([
    {
      '@type': 'SoftwareApplication',
      name: data.title,
      description: data.content,
      url: detailUrl,
      applicationCategory: categoryTitle,
      operatingSystem: 'Web',
      image: data.thumbnail_url || undefined,
      sameAs: data.url,
      dateModified,
      featureList: tags.length ? tags : undefined,
      author: { '@id': organization['@id'] },
      publisher: { '@id': organization['@id'] },
    },
    organization,
    breadcrumbJsonLd([
      { name: copy.breadcrumbHome, url: siteUrlFor() },
      { name: categoryTitle, url: siteUrlFor(`/category/${data.category_name}`) },
      { name: data.title, url: detailUrl },
    ]),
  ]);
  const reportHref = CONTACT_US_EMAIL
    ? `mailto:${CONTACT_US_EMAIL}?subject=${encodeURIComponent(`Outdated tool: ${data.title}`)}&body=${encodeURIComponent(detailUrl)}`
    : null;
  const detailSections = parseDetailSections(data.detail);
  const sectionTitles: Record<DetailSectionKey, string> = {
    overview: catalogT('overview'),
    features: catalogT('features'),
    useCases: catalogT('useCases'),
    howTo: catalogT('howTo'),
    pricing: catalogT('pricing'),
    faq: catalogT('faq'),
    other: catalogT('moreDetails'),
  };
  const anchorItems = [
    ...detailSections.map((section) => ({
      id: SECTION_ANCHORS[section.key],
      label: sectionTitles[section.key],
    })),
    ...(similarTools?.length ? [{ id: 'alternatives', label: catalogT('alternatives') }] : []),
    ...(taggedTools.length ? [{ id: 'related-tags', label: catalogT('tags') }] : []),
    ...(relatedIntents.length ? [{ id: 'related-guides', label: homeT('bestGuides') }] : []),
  ];
  const updateHref = '/submit';

  return (
    <div className='w-full pb-6'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <nav
        className='flex flex-wrap items-center gap-2 px-4 pt-6 text-sm text-white/60 lg:px-6'
        aria-label='Breadcrumb'
      >
        <Link href='/' className='transition-colors hover:text-white'>
          {copy.breadcrumbHome}
        </Link>
        <span aria-hidden='true'>/</span>
        <Link href={`/category/${data.category_name}`} className='transition-colors hover:text-white'>
          {categoryTitle}
        </Link>
        <span aria-hidden='true'>/</span>
        <span className='text-white/80'>{data.title}</span>
      </nav>

      <section className='px-4 pt-6 lg:px-6 lg:pt-8'>
        <div className='flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex min-w-0 flex-1 flex-col'>
            <div className='flex flex-wrap items-center gap-3'>
              <Link
                href={`/category/${data.category_name}`}
                className='inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
              >
                {categoryTitle}
              </Link>
              {data.star_rating > 0 && (
                <span
                  className='inline-flex items-center gap-1 text-xs font-medium text-white/70'
                  title={`${copy.rating}: ${data.star_rating} / 5`}
                >
                  <Star className='size-3.5 fill-amber-400 text-amber-400' aria-hidden='true' />
                  {copy.rating} {data.star_rating}
                </span>
              )}
            </div>
            <h1 className='mt-4 text-balance text-3xl font-bold tracking-tight lg:text-5xl'>{data.title}</h1>
            <p className='mt-4 max-w-2xl text-sm leading-7 text-white/60 lg:text-base'>{data.content}</p>
            <div className='mt-6 flex flex-wrap items-center gap-3'>
              <a href={data.url} target='_blank' rel='nofollow noreferrer' className={PRIMARY_BUTTON}>
                {t('visitWebsite')}
                <ArrowUpRight className='size-4' aria-hidden='true' />
              </a>
              <Link href={updateHref} className={SECONDARY_BUTTON}>
                <Pencil className='size-4' aria-hidden='true' />
                {catalogT('updateTool')}
              </Link>
              {catalogDate && (
                <span className='text-xs text-white/60'>
                  {copy.checked}: {catalogDate}
                </span>
              )}
            </div>
          </div>
          <div className='relative block w-full shrink-0 lg:w-[430px]'>
            <CoverImage
              title={data.title}
              src={data.thumbnail_url || ''}
              className='aspect-[16/10] w-full rounded-xl border border-white/10'
            />
          </div>
        </div>
      </section>

      {anchorItems.length > 0 && (
        <nav
          aria-label={catalogT('sections')}
          className='sticky top-16 z-30 mx-4 mt-6 border-y border-white/[0.06] bg-[#07070D]/85  lg:mx-6 lg:rounded-xl lg:border lg:px-2'
        >
          <ul className='no-scrollbar flex items-center gap-1 overflow-x-auto py-2'>
            {anchorItems.map((item) => (
              <li key={item.id} className='shrink-0'>
                <a
                  href={`#${item.id}`}
                  className='inline-flex h-8 items-center rounded-lg px-3.5 text-xs font-medium text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {detailSections.length > 0 && (
        <div className='flex flex-col gap-10 px-4 lg:gap-12 lg:px-6'>
          {detailSections.map((section) => {
            const headingId = `${SECTION_ANCHORS[section.key]}-heading`;
            return (
              <section
                key={section.key}
                id={SECTION_ANCHORS[section.key]}
                aria-labelledby={headingId}
                className='scroll-mt-32'
              >
                <h2 id={headingId} className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
                  {sectionTitles[section.key]}
                </h2>
                <div className='mt-5'>
                  <MarkdownProse markdown={section.markdown} />
                </div>
              </section>
            );
          })}
        </div>
      )}

      {!!similarTools?.length && (
        <section id='alternatives' className='mt-12 scroll-mt-32 px-4 lg:px-6' aria-labelledby='alternatives-heading'>
          <h2 id='alternatives-heading' className='text-xl font-bold text-white'>
            {catalogT('alternatives')}
          </h2>
          <div className='mt-5'>
            <WebNavCardList dataList={similarTools} categoryTitles={categoryTitles} />
          </div>
        </section>
      )}
      {taggedTools.length > 0 && (
        <section id='related-tags' className='mt-12 scroll-mt-32 px-4 lg:px-6' aria-labelledby='related-tags-heading'>
          <h2 id='related-tags-heading' className='text-xl font-bold text-white'>
            {catalogT('tags')}
          </h2>
          <div className='mt-5'>
            <WebNavCardList dataList={taggedTools} />
          </div>
        </section>
      )}
      {relatedIntents.length > 0 && (
        <section
          id='related-guides'
          className='mt-12 scroll-mt-32 px-4 lg:px-6'
          aria-labelledby='related-guides-heading'
        >
          <h2 id='related-guides-heading' className='text-xl font-bold text-white'>
            {homeT('bestGuides')}
          </h2>
          <nav className='mt-5 flex flex-wrap gap-2'>
            {relatedIntents.map((intent) => (
              <Link
                className='inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
                href={`/best/${intent.slug}`}
                key={intent.slug}
              >
                {intent.labels[intentLocale]}
              </Link>
            ))}
          </nav>
        </section>
      )}
      {reportHref && (
        <div className='px-4 pb-6 pt-8 text-xs text-white/45 lg:px-6'>
          <a className='hover:text-white' href={reportHref}>
            {copy.report}
          </a>
        </div>
      )}
    </div>
  );
}
