/* eslint-disable react/jsx-no-target-blank */

import Link from 'next/link';
import { WebNavigation } from '@/db/types';
import { ArrowUpRight, CircleArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { formatCategoryLabel } from '@/lib/utils';
import CoverImage from '@/components/image/CoverImage';

export default function WebNavCard({ name, thumbnail_url, title, url, content, category_name }: WebNavigation) {
  const t = useTranslations('Home');

  return (
    <article className='card-surface group relative flex h-full flex-col overflow-hidden rounded-2xl shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-glow'>
      <Link href={`/ai/${name}`} title={title} className='relative block overflow-hidden'>
        <CoverImage
          src={thumbnail_url || ''}
          title={title}
          className='aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.04]'
        />
        {category_name && (
          <span className='absolute left-3 top-3 z-20 max-w-[70%] truncate rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white/80 backdrop-blur-md'>
            {formatCategoryLabel(category_name)}
          </span>
        )}
        <div className='absolute inset-0 z-20 flex items-center justify-center bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100'>
          <span className='inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black shadow-lg'>
            {t('checkDetail')}
            <CircleArrowRight className='size-3.5' />
          </span>
        </div>
      </Link>
      <div className='flex flex-1 flex-col gap-2 p-4'>
        <div className='flex items-start justify-between gap-2'>
          <Link href={`/ai/${name}`} title={title} className='min-w-0 flex-1'>
            <h3 className='line-clamp-1 text-[15px] font-semibold text-white transition-colors group-hover:text-brand-light'>
              {title}
            </h3>
          </Link>
          <a
            href={url}
            title={title}
            target='_blank'
            rel='nofollow'
            className='flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/50 transition-colors hover:border-brand/50 hover:text-white'
          >
            <ArrowUpRight className='size-3.5' />
            <span className='sr-only'>{title}</span>
          </a>
        </div>
        <p className='line-clamp-2 text-xs leading-5 text-white/50'>{content}</p>
        <div className='mt-auto flex items-center justify-between border-t border-white/[0.06] pt-3'>
          <Link
            href={`/ai/${name}`}
            title={title}
            className='text-xs font-medium text-white/45 transition-colors hover:text-brand-light'
          >
            {t('checkDetail')}
          </Link>
          <a
            href={url}
            title={title}
            target='_blank'
            rel='nofollow'
            className='inline-flex items-center gap-1 text-xs font-medium text-white/60 transition-colors hover:text-brand-light'
          >
            {t('visit')}
            <ArrowUpRight className='size-3' />
          </a>
        </div>
      </div>
    </article>
  );
}
