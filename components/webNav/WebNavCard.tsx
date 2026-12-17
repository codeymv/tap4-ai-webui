/* eslint-disable react/jsx-no-target-blank */

import { WebNavigation } from '@/db/types';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import toolPath from '@/lib/tool-path';
import { formatCategoryLabel } from '@/lib/utils';
import CoverImage from '@/components/image/CoverImage';
import { Link } from '@/app/navigation';

export default function WebNavCard({
  name,
  thumbnail_url,
  title,
  url,
  content,
  category_name,
  categoryLabel,
}: WebNavigation & { categoryLabel?: string }) {
  const t = useTranslations('Home');
  const category = categoryLabel || (category_name ? formatCategoryLabel(category_name) : '');

  return (
    <article className='card-surface group relative flex h-full flex-col overflow-hidden rounded-2xl shadow-card transition-all duration-300 focus-within:border-brand/40 focus-within:ring-2 focus-within:ring-brand/60 hover:-translate-y-1 hover:border-brand/40 hover:shadow-glow motion-reduce:hover:translate-y-0'>
      <div className='relative block overflow-hidden'>
        <CoverImage
          src={thumbnail_url || ''}
          title={title}
          className='aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transform-none'
        />
        {category && (
          <span className='pointer-events-none absolute left-3 top-3 z-20 max-w-[70%] truncate rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white/80 backdrop-blur-md'>
            {category}
          </span>
        )}
        <div className='pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none'>
          <span className='inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black shadow-lg'>
            {t('checkDetail')}
          </span>
        </div>
      </div>
      <div className='flex flex-1 flex-col gap-2 p-4'>
        <h3 className='line-clamp-1 text-[15px] font-semibold text-white transition-colors group-hover:text-brand-light'>
          <Link
            href={toolPath(name)}
            title={title}
            className='after:absolute after:inset-0 after:z-10 after:rounded-2xl focus-visible:outline-none'
          >
            {title}
          </Link>
        </h3>
        <p className='line-clamp-2 text-xs leading-5 text-white/60'>{content}</p>
        <div className='mt-auto flex items-center justify-between border-t border-white/[0.06] pt-3'>
          <span className='text-xs font-medium text-white/60 transition-colors group-hover:text-brand-light'>
            {t('checkDetail')}
          </span>
          <a
            href={url}
            title={title}
            target='_blank'
            rel='nofollow'
            className='relative z-20 inline-flex items-center gap-1 rounded text-xs font-medium text-white/70 transition-colors hover:text-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
          >
            {t('visit')}
            <ArrowUpRight className='size-3' />
          </a>
        </div>
      </div>
    </article>
  );
}
