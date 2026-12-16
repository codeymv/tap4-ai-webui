/* eslint-disable react/jsx-props-no-spreading */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { countTools, getCategory, listCategoriesWithCounts, listCategoryTags, listTools } from '@/db/queries';
import { getTranslations } from 'next-intl/server';

import { parseSort, parseTag, parseView, sortToOrder } from '@/lib/catalog';
import { getCategoryLabel, localizeCategoryTitles } from '@/lib/category-labels';
import { InfoPageSize, RevalidateOneHour } from '@/lib/constants';
import { buildFaqEntries } from '@/lib/faq';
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

import Content from '../../Content';

export const revalidate = RevalidateOneHour * 6;

export async function generateMetadata({
  params,
}: {
  params: { code: string; locale: string; pageNum?: string };
}): Promise<Metadata> {
  const category = await getCategory(params.code);
  if (!category) notFound();

  const page = Number(params.pageNum || 1);
  if (!Number.isInteger(page) || page < 2) notFound();
  const t = await getTranslations({ locale: params.locale, namespace: 'Metadata.category' });
  const categoryLabel = getCategoryLabel(category.name, category.title, params.locale);
  const count = await countTools(params.code);
  const titleKey = /^(AI|KI|ИИ)/i.test(categoryLabel) ? 'pageTitleShort' : 'pageTitle';
  const title = t(titleKey, { category: categoryLabel, page });
  const description = t('description', { category: categoryLabel, count });
  const path = `/category/${params.code}/page/${page}`;

  return {
    title,
    description,
    alternates: languageAlternates(params.locale, path),
    ...socialMetadata({ locale: params.locale, path, title, description }),
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: { code: string; locale: string; pageNum?: string };
  searchParams?: { sort?: string; view?: string; tag?: string };
}) {
  const currentPage = Number(params?.pageNum || 1);
  if (!Number.isInteger(currentPage) || currentPage < 2) notFound();
  const start = (currentPage - 1) * InfoPageSize;
  const sort = parseSort(searchParams?.sort);
  const view = parseView(searchParams?.view, 'list');
  const activeTag = parseTag(searchParams?.tag);

  const [category, categoryList] = await Promise.all([getCategory(params.code), listCategoriesWithCounts()]);
  if (!category) notFound();

  const [navigationList, count, tags, sidebarTools] = await Promise.all([
    listTools({
      category: params.code,
      tag: activeTag,
      limit: InfoPageSize,
      offset: start,
      order: sortToOrder(sort),
    }),
    countTools(params.code, activeTag),
    listCategoryTags(params.code, [category.title || '', category.name]),
    listTools({ category: params.code, limit: 4, order: 'rating_desc' }),
  ]);
  if (!navigationList.length) notFound();

  const categoryTitles = localizeCategoryTitles(categoryList || [], params.locale);
  const relatedCategories = (categoryList || [])
    .filter((item) => item.name !== params.code)
    .sort((a, b) => b.tool_count - a.tool_count || (a.sort ?? 0) - (b.sort ?? 0))
    .slice(0, 6);
  const headerTitle = getCategoryLabel(category.name, category.title, params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: 'Metadata.category' });
  const faqT = await getTranslations({ locale: params.locale, namespace: 'Faq' });
  const categoryT = await getTranslations({ locale: params.locale, namespace: 'Category' });
  const catalogT = await getTranslations({ locale: params.locale, namespace: 'Catalog' });
  const titleKey = /^(AI|KI|ИИ)/i.test(headerTitle) ? 'pageTitleShort' : 'pageTitle';
  const title = t(titleKey, { category: headerTitle, page: currentPage });
  const description = t('description', { category: headerTitle, count: count || 0 });
  const path = `/category/${params.code}`;
  const jsonLd = jsonLdGraph([
    {
      '@type': 'CollectionPage',
      name: title,
      description,
      url: localizedUrl(params.locale, `${path}/page/${currentPage}`),
      inLanguage: getHtmlLang(params.locale),
      mainEntity: itemListJsonLd(navigationList || [], params.locale),
    },
    breadcrumbJsonLd([
      { name: categoryT('home'), url: localizedUrl(params.locale) },
      { name: catalogT('categories'), url: localizedUrl(params.locale, '/category') },
      { name: headerTitle, url: localizedUrl(params.locale, path) },
      { name: title, url: localizedUrl(params.locale, `${path}/page/${currentPage}`) },
    ]),
    faqJsonLd(buildFaqEntries((key) => faqT(key))),
  ]);

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Content
        headerTitle={headerTitle}
        navigationList={navigationList!}
        currentPage={currentPage}
        total={count!}
        pageSize={InfoPageSize}
        route={path}
        categoryTitles={categoryTitles}
        sort={sort}
        view={view}
        activeTag={activeTag}
        tags={tags}
        relatedCategories={relatedCategories}
        sidebarTools={sidebarTools}
      />
    </>
  );
}
