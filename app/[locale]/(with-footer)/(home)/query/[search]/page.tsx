import { Suspense } from 'react';
import { Metadata } from 'next';
import nextDynamic from 'next/dynamic';
import { listCategories, listTools } from '@/db/queries';
import { getTranslations } from 'next-intl/server';

import { RevalidateHalfHour } from '@/lib/constants';
import decodeRouteParam from '@/lib/route-param';
import { siteUrlFor } from '@/lib/seo';
import Empty from '@/components/Empty';
import Faq from '@/components/Faq';
import WebNavCardList from '@/components/webNav/WebNavCardList';

import { TagList } from '../../Tag';
import Loading from './loading';

const ScrollToTop = nextDynamic(() => import('@/components/page/ScrollToTop'), { ssr: false });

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

export const revalidate = RevalidateHalfHour;

export default async function Page({ params }: { params: { search?: string } }) {
  const t = await getTranslations('Home');
  const [categoryList, dataList] = await Promise.all([
    listCategories(),
    listTools({ searchDetail: decodeRouteParam(params?.search), order: 'id_desc' }),
  ]);
  const categoryTitles = Object.fromEntries((categoryList || []).map((item) => [item.name, item.title]));

  return (
    <Suspense fallback={<Loading />}>
      <div className='mt-8'>
        {params?.search && (
          <TagList
            data={categoryList!.map((item) => ({
              id: String(item.id),
              name: item.title,
              href: `/category/${item.name}`,
            }))}
          />
        )}
      </div>
      <section className='mt-8 flex flex-col gap-6 pb-6'>
        {dataList && !!dataList.length && params?.search ? (
          <>
            <h2 className='text-left text-xl font-bold tracking-tight text-white lg:text-2xl'>
              {t('result')}
              <span className='ml-2 text-sm font-normal text-white/60'>({dataList.length})</span>
            </h2>
            <WebNavCardList dataList={dataList!} categoryTitles={categoryTitles} />
          </>
        ) : (
          <div className='rounded-xl border border-white/[0.08] bg-white/[0.02] py-16'>
            <Empty title={t('empty')} />
          </div>
        )}
      </section>
      <div className='border-t border-white/[0.06]'>
        <Faq />
      </div>
      <ScrollToTop />
    </Suspense>
  );
}
