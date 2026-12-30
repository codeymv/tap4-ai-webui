'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import type { SubmitBrowseItem } from '@/lib/submit-browse';
import { trackSubmitBrowseEvent } from '@/lib/submit-browse-events';
import { LINK_SUBTLE } from '@/lib/ui-styles';
import { cn } from '@/lib/utils';

export default function SubmitBrowseSteps({
  items,
  onProgressChange,
}: {
  items: SubmitBrowseItem[];
  onProgressChange: (count: number) => void;
}) {
  const t = useTranslations('Submit');
  const [visited, setVisited] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const visitedRef = useRef<string[]>([]);
  const viewedKeyRef = useRef('');

  useEffect(() => {
    const key = items.map((item) => item.href).join('|');
    if (items.length && key !== viewedKeyRef.current) {
      viewedKeyRef.current = key;
      trackSubmitBrowseEvent('submit_browse_view', { item_count: items.length });
    }
  }, [items]);

  if (!items.length) return null;

  const doneCount = visited.length;
  const complete = doneCount === items.length;

  const handleClick = (item: SubmitBrowseItem) => {
    const isNew = !visitedRef.current.includes(item.href);
    const nextVisited = isNew ? [...visitedRef.current, item.href] : visitedRef.current;
    if (isNew) {
      visitedRef.current = nextVisited;
      setVisited(nextVisited);
      onProgressChange(nextVisited.length);
    }
    trackSubmitBrowseEvent('submit_browse_click', { page_type: item.type, position: item.position });
    if (isNew && nextVisited.length === items.length) {
      trackSubmitBrowseEvent('submit_browse_complete', { browse_count: nextVisited.length });
      toast.success(t('browseReady'), { position: 'top-center' });
    }
  };

  return (
    <section className='space-y-3' aria-label={t('browseTitle')}>
      <div className='flex items-center justify-between gap-3'>
        <p className='text-sm font-medium text-white/90'>
          {t('browseTitle')} ({doneCount}/{items.length})
        </p>
        <button
          className={cn(LINK_SUBTLE, 'shrink-0 text-xs')}
          onClick={() => setCollapsed((value) => !value)}
          type='button'
        >
          {collapsed ? t('browseExpand') : t('browseSkip')}
        </button>
      </div>
      <div
        aria-label={t('browseTitle')}
        aria-valuemax={items.length}
        aria-valuemin={0}
        aria-valuenow={doneCount}
        className='h-1 w-full overflow-hidden rounded-full bg-white/[0.08]'
        role='progressbar'
      >
        <div
          className='h-full rounded-full bg-brand transition-[width] duration-200'
          style={{ width: `${(doneCount / items.length) * 100}%` }}
        />
      </div>
      {!collapsed && (
        <ul className='space-y-1'>
          {items.map((item) => {
            const done = visited.includes(item.href);
            return (
              <li key={item.href}>
                <a
                  className='flex h-11 items-center gap-3 rounded-lg px-2 text-sm text-white/80 transition-colors hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
                  href={item.href}
                  onClick={() => handleClick(item)}
                  rel='noopener noreferrer'
                  target='_blank'
                >
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-full text-xs',
                      done ? 'bg-brand text-white' : 'bg-white/[0.06] text-white/50',
                    )}
                  >
                    {done ? <Check className='size-3' /> : item.position}
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate', done && 'text-white/45')}>{item.title}</span>
                  <ArrowUpRight className={cn('size-4 shrink-0', done ? 'text-white/30' : 'text-white/45')} />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {complete && <p className='text-sm text-white/70'>{t('browseReady')}</p>}
    </section>
  );
}
