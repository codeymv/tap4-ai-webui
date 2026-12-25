import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { STARTUP_LIST } from '@/lib/constants';

import PriceItem from './PriceItem';
import TagItem from './TagItem';

export default function MobileTable() {
  const t = useTranslations('Startup.table');

  return (
    <div className='mb-10 space-y-3 lg:hidden'>
      <div className='flex h-10 items-center justify-between rounded-xl bg-white/[0.04] px-4 text-xs font-semibold uppercase tracking-wider text-white/60'>
        <div>{t('website')}</div>
        <div>{t('submission')}</div>
      </div>
      <div className='flex flex-col gap-3'>
        {STARTUP_LIST.map((item) => (
          <div
            key={`${item.Website}-${item.DA}`}
            className='flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4'
          >
            <div className='flex min-w-0 flex-1 flex-col gap-2'>
              <div className='flex items-center gap-2'>
                <span className='inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] px-1.5 text-xs font-semibold text-white/80'>
                  <span className='sr-only'>{t('da')} </span>
                  {item.DA}
                </span>
                <span className='truncate text-sm font-medium text-white'>{item.Website}</span>
              </div>
              {item.Tag ? (
                <div className='flex flex-wrap gap-1.5'>
                  {item.Tag.split(',').map((tag) => (
                    <TagItem key={tag} title={tag} />
                  ))}
                </div>
              ) : null}
              <PriceItem title={item.Price} isFree={item.Price.toLowerCase() === 'free'} />
            </div>
            <a
              href={item.URL}
              target='_blank'
              rel='noreferrer'
              className='flex-center size-11 shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.02] text-white/60 transition-colors hover:text-white'
            >
              <ArrowUpRight className='size-4' />
              <span className='sr-only'>{item.Website}</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
