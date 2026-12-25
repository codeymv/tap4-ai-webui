/* eslint-disable react/jsx-no-target-blank */

import { WebNavigation } from '@/db/types';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import toolPath from '@/lib/tool-path';
import CoverImage from '@/components/image/CoverImage';
import { Link } from '@/app/navigation';

export default function WebNavCard({ name, thumbnail_url, title, url, content }: WebNavigation) {
  const t = useTranslations('Home');

  return (
    <article className='flex h-full flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.02]'>
      <CoverImage className='aspect-[16/10] w-full' src={thumbnail_url || ''} title={title} />
      <div className='flex flex-1 flex-col gap-2 p-4'>
        <h3 className='line-clamp-1 text-sm font-semibold text-white'>
          <Link
            className='hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
            href={toolPath(name)}
            title={title}
          >
            {title}
          </Link>
        </h3>
        <p className='line-clamp-2 text-xs leading-5 text-white/60'>{content}</p>
        <div className='mt-auto flex items-center justify-between pt-2'>
          <Link className='text-xs font-medium text-white/70 hover:text-white' href={toolPath(name)}>
            {t('checkDetail')}
          </Link>
          <a
            className='inline-flex items-center gap-1 text-xs font-medium text-white/70 hover:text-white'
            href={url}
            rel='nofollow'
            target='_blank'
            title={title}
          >
            {t('visit')}
            <ArrowUpRight className='size-3' />
          </a>
        </div>
      </div>
    </article>
  );
}
