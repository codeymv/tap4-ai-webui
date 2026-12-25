'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import BaseImage from './BaseImage';

type CoverImageProps = {
  className?: string;
  imageClassName?: string;
  src?: string | null;
  title: string;
};

export default function CoverImage({ className, imageClassName, src, title }: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  const initial = Array.from(title.trim())[0]?.toUpperCase() || 'A';

  return (
    <div className={cn('relative isolate overflow-hidden bg-[#151622]', className)}>
      <div className='absolute inset-0 flex items-center justify-center text-lg font-semibold text-white/45'>
        {initial}
      </div>
      {src && !failed && (
        <BaseImage
          alt={title}
          className={cn('absolute inset-0 z-10 size-full object-cover', imageClassName)}
          fill
          onError={() => setFailed(true)}
          sizes='(min-width: 1280px) 300px, (min-width: 1024px) 33vw, 100vw'
          src={src}
          title={title}
        />
      )}
    </div>
  );
}
