import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { parseSort, parseView } from '@/lib/catalog';
import { RevalidateOneHour } from '@/lib/constants';
import { siteUrlFor, socialMetadata } from '@/lib/seo';

import ExploreList from '../../ExploreList';

export const revalidate = RevalidateOneHour * 6;

export async function generateMetadata({ params }: { params: { locale: string; pageNum: string } }): Promise<Metadata> {
  const page = Number(params.pageNum);
  if (!Number.isInteger(page) || page < 2) notFound();
  const t = await getTranslations({ locale: params.locale, namespace: 'Metadata.explore' });
  const title = `${t('title')} · ${page}`;
  const description = t('description');
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrlFor(`/explore/page/${page}`) },
    ...socialMetadata({ path: `/explore/page/${page}`, title, description }),
  };
}

export default function Page({
  params: { pageNum },
  searchParams,
}: {
  params: { pageNum: string };
  searchParams?: { sort?: string; view?: string };
}) {
  const page = Number(pageNum);
  if (!Number.isInteger(page) || page < 2) notFound();
  return (
    <ExploreList pageNum={pageNum} sort={parseSort(searchParams?.sort)} view={parseView(searchParams?.view, 'grid')} />
  );
}
