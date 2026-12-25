/* eslint-disable react/jsx-no-target-blank */

import { WebNavigation } from '@/db/types';
import { ArrowUpRight, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

import toolPath from '@/lib/tool-path';
import CoverImage from '@/components/image/CoverImage';
import { Link } from '@/app/navigation';

export default function WebNavRow({
  name,
  thumbnail_url,
  title,
  url,
  content,
  star_rating,
  categoryLabel,
}: WebNavigation & { categoryLabel?: string }) {
  const t = useTranslations('Home');

  return (
    <article className='flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:gap-4'>
      <CoverImage className='size-12 shrink-0 rounded-lg sm:size-16' src={thumbnail_url || ''} title={title} />
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <h3 className='line-clamp-1 text-sm font-semibold text-white'>
            <Link
              className='hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
              href={toolPath(name)}
              title={title}
            >
              {title}
            </Link>
          </h3>
          {categoryLabel && <span className='text-xs text-white/45'>{categoryLabel}</span>}
          {star_rating > 0 && (
            <span className='inline-flex items-center gap-1 text-xs text-white/50'>
              <Star className='size-3 fill-amber-400 text-amber-400' aria-hidden='true' />
              {star_rating}
            </span>
          )}
        </div>
        <p className='mt-1 line-clamp-2 text-xs leading-5 text-white/60'>{content}</p>
        <a
          className='mt-2 inline-flex items-center gap-1 text-xs font-medium text-white/70 hover:text-white'
          href={url}
          rel='nofollow'
          target='_blank'
          title={title}
        >
          {t('visit')}
          <ArrowUpRight className='size-3' aria-hidden='true' />
        </a>
      </div>
    </article>
  );
}
