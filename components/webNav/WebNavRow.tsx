/* eslint-disable react/jsx-no-target-blank */

import { WebNavigation } from '@/db/types';
import { ArrowUpRight, ChevronDown, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

import toolPath from '@/lib/tool-path';
import { formatCategoryLabel } from '@/lib/utils';
import CoverImage from '@/components/image/CoverImage';
import { Link } from '@/app/navigation';

export default function WebNavRow({
  name,
  thumbnail_url,
  title,
  url,
  content,
  tag_name,
  star_rating,
  category_name,
  categoryLabel,
  expandable = false,
}: WebNavigation & { categoryLabel?: string; expandable?: boolean }) {
  const t = useTranslations('Home');
  const catalogT = useTranslations('Catalog');
  const category = categoryLabel || (category_name ? formatCategoryLabel(category_name) : '');
  const tags =
    tag_name
      ?.split(',')
      .map((tag) => tag.trim())
      .filter(Boolean) || [];

  return (
    <article className='card-surface group relative flex gap-3 rounded-2xl p-4 transition-all duration-300 focus-within:border-brand/40 focus-within:ring-2 focus-within:ring-brand/60 hover:border-brand/40 hover:shadow-glow sm:gap-4'>
      <div className='shrink-0'>
        <CoverImage
          compact
          src={thumbnail_url || ''}
          title={title}
          className='size-12 rounded-xl border border-white/10 sm:size-16 lg:size-20'
        />
      </div>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          {category && (
            <span className='pointer-events-none rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-[11px] font-medium text-brand-light'>
              {category}
            </span>
          )}
          {star_rating > 0 && (
            <span className='inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-white/70'>
              <Star className='size-3 fill-amber-400 text-amber-400' aria-hidden='true' />
              {star_rating}
            </span>
          )}
        </div>
        <h3 className='mt-1.5 line-clamp-1 text-base font-semibold text-white transition-colors group-hover:text-brand-light'>
          <Link
            href={toolPath(name)}
            title={title}
            className='after:absolute after:inset-0 after:z-10 after:rounded-2xl focus-visible:outline-none'
          >
            {title}
          </Link>
        </h3>
        <p className='mt-1 line-clamp-2 text-sm leading-6 text-white/60'>{content}</p>
        <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
          {tags.length > 0 ? (
            <ul className='pointer-events-none flex flex-wrap gap-1.5'>
              {tags.slice(0, 4).map((tag) => (
                <li
                  key={tag}
                  className='rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/60'
                >
                  {tag}
                </li>
              ))}
            </ul>
          ) : (
            <span />
          )}
          <a
            href={url}
            title={title}
            target='_blank'
            rel='nofollow'
            className='relative z-20 inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/75 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
          >
            {t('visit')}
            <ArrowUpRight className='size-3.5' aria-hidden='true' />
          </a>
        </div>
        {expandable && content && (
          <details className='group/details relative z-20 mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2'>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 [&::-webkit-details-marker]:hidden'>
              {catalogT('whatIs', { title })}
              <ChevronDown
                className='size-3.5 shrink-0 transition-transform group-open/details:rotate-180'
                aria-hidden='true'
              />
            </summary>
            <p className='mt-2 text-xs leading-6 text-white/60'>{content}</p>
          </details>
        )}
      </div>
    </article>
  );
}
