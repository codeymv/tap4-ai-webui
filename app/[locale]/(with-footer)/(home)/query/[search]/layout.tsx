import { getTranslations } from 'next-intl/server';

import decodeRouteParam from '@/lib/route-param';
import SearchForm from '@/components/home/SearchForm';

export default async function Layout({ children, params }: { children: React.ReactNode; params: { search?: string } }) {
  const t = await getTranslations('Home');

  return (
    <div className='relative mx-auto w-full max-w-pc px-4 lg:px-6'>
      <div className='my-10 flex flex-col items-center gap-3 text-center lg:my-16'>
        <h1 className='text-gradient max-w-3xl text-balance text-3xl font-bold tracking-tight lg:text-5xl'>
          {t('title')}
        </h1>
        <h2 className='max-w-2xl text-balance text-sm leading-7 text-white/55 lg:text-base'>{t('subTitle')}</h2>
      </div>
      <div className='flex w-full items-center justify-center'>
        <SearchForm size='lg' className='max-w-2xl' defaultSearch={decodeRouteParam(params?.search)} />
      </div>
      {children}
    </div>
  );
}
