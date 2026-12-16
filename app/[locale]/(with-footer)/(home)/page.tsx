import { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { countTools, listCategories, listTools } from '@/db/queries';
import { ArrowRight, Sparkles } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { RevalidateOneHour } from '@/lib/constants';
import { BASE_URL } from '@/lib/env';
import CategoryIcon from '@/components/CategoryIcon';
import Faq from '@/components/Faq';
import SearchForm from '@/components/home/SearchForm';
import WebNavCardList from '@/components/webNav/WebNavCardList';

import { TagList } from './Tag';

const ScrollToTop = dynamic(() => import('@/components/page/ScrollToTop'), { ssr: false });

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({
    locale,
    namespace: 'Metadata.home',
  });

  return {
    metadataBase: new URL(BASE_URL),
    title: t('title'),
    description: t('description'),
    keywords: t('keywords'),
    alternates: {
      canonical: './',
    },
  };
}

export const revalidate = RevalidateOneHour;

export default async function Page() {
  const t = await getTranslations('Home');
  const [categoryList, navigationList, totalTools] = await Promise.all([
    listCategories(),
    listTools({ limit: 100, order: 'id_desc' }),
    countTools(),
  ]);

  const categories = categoryList || [];
  const tools = navigationList || [];
  const categoryTitles = Object.fromEntries(categories.map((item) => [item.name, item.title]));

  return (
    <div className='relative w-full'>
      <section className='relative overflow-hidden border-b border-white/[0.05]'>
        <div className='bg-grid mask-fade-b pointer-events-none absolute inset-0 opacity-60' />
        <div className='pointer-events-none absolute -top-48 left-1/2 h-[460px] w-[760px] -translate-x-1/2 rounded-full bg-brand/25 blur-[120px]' />
        <div className='pointer-events-none absolute right-[8%] top-24 size-64 rounded-full bg-brand-cyan/10 blur-[100px]' />
        <div className='relative mx-auto flex max-w-pc flex-col items-center px-4 pb-14 pt-14 text-center lg:px-6 lg:pb-20 lg:pt-24'>
          <span className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white/70 backdrop-blur-xl'>
            <Sparkles className='size-3.5 text-brand-light' />
            {t('heroBadge')}
          </span>
          <h1 className='text-gradient mt-6 max-w-4xl text-balance text-3xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl'>
            {t('title')}
          </h1>
          <p className='mt-5 max-w-2xl text-balance text-sm leading-7 text-white/55 lg:text-base'>{t('subTitle')}</p>
          <SearchForm size='lg' className='mt-8 max-w-2xl' />
          <div className='mt-6 w-full max-w-4xl'>
            <TagList
              data={categories.map((item) => ({
                id: String(item.id),
                name: item.title,
                href: `/category/${item.name}`,
              }))}
            />
          </div>
          <dl className='mt-10 grid w-full max-w-2xl grid-cols-3 gap-2 sm:gap-3 lg:mt-14 lg:gap-4'>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statTools')}
              </dt>
              <dd className='order-1 break-words text-center text-base font-bold leading-tight text-white sm:text-2xl lg:text-3xl'>
                {totalTools}+
              </dd>
            </div>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statCategories')}
              </dt>
              <dd className='order-1 break-words text-center text-base font-bold leading-tight text-white sm:text-2xl lg:text-3xl'>
                {categories.length}
              </dd>
            </div>
            <div className='glass-panel flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-4 sm:px-3 lg:py-5'>
              <dt className='order-2 break-words text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-white/60 sm:text-[11px] lg:text-xs'>
                {t('statFrequency')}
              </dt>
              <dd className='order-1 max-w-full break-words bg-gradient-to-r from-brand-light to-brand-cyan bg-clip-text text-center text-base font-bold leading-tight text-transparent sm:text-2xl lg:text-3xl'>
                {t('statDaily')}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className='mx-auto w-full max-w-pc px-4 lg:px-6'>
        {categories.length > 0 && (
          <section className='pt-14 lg:pt-20' aria-labelledby='browse-categories'>
            <div className='flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between'>
              <div>
                <h2 id='browse-categories' className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
                  {t('browseCategories')}
                </h2>
                <p className='mt-2 text-sm text-white/60'>{t('browseCategoriesSub')}</p>
              </div>
            </div>
            <div className='mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4'>
              {categories.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  href={`/category/${item.name}`}
                  title={item.title}
                  className='card-surface group flex items-center gap-3 rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-glow motion-reduce:hover:translate-y-0 lg:p-4'
                >
                  <CategoryIcon label={`${item.name} ${item.title}`} className='size-9 sm:size-10' />
                  <span className='min-w-0 flex-1 text-xs font-medium leading-snug text-white/85 transition-colors group-hover:text-white sm:text-sm'>
                    {item.title}
                  </span>
                  <ArrowRight className='hidden size-4 shrink-0 text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-brand-light sm:block' />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className='pb-4 pt-14 lg:pt-20' aria-labelledby='ai-tools-list'>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
            <div>
              <h2 id='ai-tools-list' className='text-2xl font-bold tracking-tight text-white lg:text-3xl'>
                {t('featured')}
              </h2>
              <p className='mt-2 text-sm text-white/60'>{t('featuredSub')}</p>
            </div>
            <Link
              href='/explore'
              className='inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white'
            >
              {t('viewAll')}
              <ArrowRight className='size-4' />
            </Link>
          </div>
          <div className='mt-7'>
            <WebNavCardList dataList={tools} categoryTitles={categoryTitles} />
          </div>
          <div className='mt-10 flex justify-center'>
            <Link
              href='/explore'
              className='inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] px-6 py-3 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110'
            >
              {t('exploreMore')}
              <ArrowRight className='size-4' />
            </Link>
          </div>
        </section>
      </div>

      <Faq />
      <ScrollToTop />
    </div>
  );
}
