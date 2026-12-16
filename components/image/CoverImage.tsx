'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import BaseImage from './BaseImage';

type CoverImageProps = {
  className?: string;
  compact?: boolean;
  imageClassName?: string;
  src?: string | null;
  title: string;
};

export default function CoverImage({ className, compact = false, imageClassName, src, title }: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  const initial = Array.from(title.trim())[0]?.toUpperCase() || 'AI';

  return (
    <div
      className={cn(
        'relative isolate overflow-hidden bg-gradient-to-br from-[#23254A] via-[#16172B] to-[#0C0D18]',
        className,
      )}
    >
      <div className='bg-grid absolute inset-0 opacity-40' />
      <div className='absolute -right-10 -top-10 size-40 rounded-full bg-brand/20 blur-3xl' />
      <div className='absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80'>
        <span
          className={cn(
            'flex items-center justify-center border border-white/10 bg-gradient-to-br from-brand/40 to-brand/10 font-semibold text-white shadow-inner shadow-white/10 backdrop-blur-sm',
            compact ? 'size-7 rounded-lg text-sm' : 'size-12 rounded-2xl text-xl lg:size-14 lg:text-2xl',
          )}
        >
          {initial}
        </span>
        {!compact && (
          <span className='max-w-[80%] truncate text-xs font-medium tracking-wide text-white/60'>{title}</span>
        )}
      </div>
      {src && !failed && (
        <BaseImage
          src={src}
          alt={title}
          title={title}
          fill
          sizes='(min-width: 1280px) 300px, (min-width: 1024px) 33vw, 100vw'
          onError={() => setFailed(true)}
          className={cn('absolute inset-0 z-10 size-full object-cover', imageClassName)}
        />
      )}
    </div>
  );
}
