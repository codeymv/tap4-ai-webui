/* eslint-disable react/jsx-props-no-spreading */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { countTools, getCategory, listCategoriesWithCounts, listCategoryTags, listTools } from '@/db/queries';

import { parseSort, parseTag, parseView, sortToOrder } from '@/lib/catalog';
import { InfoPageSize, RevalidateOneHour } from '@/lib/constants';
import { languageAlternates } from '@/lib/seo';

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
  return {
    title: `${category.title} · ${page}`,
    alternates: languageAlternates(params.locale, `/category/${params.code}/page/${page}`),
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: { code: string; pageNum?: string };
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

  const categoryTitles = Object.fromEntries((categoryList || []).map((item) => [item.name, item.title]));
  const relatedCategories = (categoryList || [])
    .filter((item) => item.name !== params.code)
    .sort((a, b) => b.tool_count - a.tool_count || (a.sort ?? 0) - (b.sort ?? 0))
    .slice(0, 6);

  return (
    <Content
      headerTitle={category.title || params.code}
      navigationList={navigationList!}
      currentPage={currentPage}
      total={count!}
      pageSize={InfoPageSize}
      route={`/category/${params.code}`}
      categoryTitles={categoryTitles}
      sort={sort}
      view={view}
      activeTag={activeTag}
      tags={tags}
      relatedCategories={relatedCategories}
      sidebarTools={sidebarTools}
    />
  );
}
