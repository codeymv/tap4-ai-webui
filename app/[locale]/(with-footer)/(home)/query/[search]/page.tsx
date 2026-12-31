import { Metadata } from 'next';
import { listTools } from '@/db/queries';
import { getTranslations } from 'next-intl/server';

import { InfoPageSize } from '@/lib/constants';
import decodeRouteParam from '@/lib/route-param';
import { siteUrlFor } from '@/lib/seo';

import Results from './Results';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: 'Metadata.home',
  });

  return {
    title: { absolute: t('title') },
    description: t('description'),
    keywords: t('keywords'),
    robots: { index: false, follow: true },
    alternates: { canonical: siteUrlFor('') },
  };
}

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: { locale: string; search?: string } }) {
  const query = decodeRouteParam(params?.search);
  const dataList = query ? await listTools({ searchDetail: query, limit: InfoPageSize, order: 'id_desc' }) : [];

  return <Results locale={params.locale} query={query} currentPage={1} dataList={dataList} />;
}
