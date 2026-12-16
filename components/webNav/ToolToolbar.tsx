import { Clock3, LayoutGrid, List, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { buildCatalogHref, ToolSort, ToolView } from '@/lib/catalog';
import { cn } from '@/lib/utils';
import { Link } from '@/app/navigation';

export default function ToolToolbar({
  sort,
  view,
  tag,
  currentPath,
  firstPagePath,
  className,
}: {
  sort: ToolSort;
  view: ToolView;
  tag?: string;
  currentPath: string;
  firstPagePath: string;
  className?: string;
}) {
  const t = useTranslations('Catalog');

  const sortOptions: { value: ToolSort; label: string; icon: typeof Clock3 }[] = [
    { value: 'latest', label: t('sortLatest'), icon: Clock3 },
    { value: 'top', label: t('sortTopRated'), icon: Star },
  ];
  const viewOptions: { value: ToolView; label: string; icon: typeof LayoutGrid }[] = [
    { value: 'grid', label: t('viewGrid'), icon: LayoutGrid },
    { value: 'list', label: t('viewList'), icon: List },
  ];

  const itemClassName = (active: boolean) =>
    cn(
      'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
      active
        ? 'bg-brand/20 text-white shadow-glow ring-1 ring-brand/40'
        : 'text-white/65 hover:bg-white/[0.06] hover:text-white',
    );

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div
        role='group'
        aria-label={t('sortBy')}
        className='inline-flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.03] p-1'
      >
        {sortOptions.map((option) => {
          const Icon = option.icon;
          const active = sort === option.value;
          return (
            <Link
              key={option.value}
              href={buildCatalogHref(firstPagePath, { sort: option.value, view, tag })}
              aria-current={active ? 'true' : undefined}
              className={itemClassName(active)}
            >
              <Icon className='size-3.5' aria-hidden='true' />
              {option.label}
            </Link>
          );
        })}
      </div>
      <div
        role='group'
        aria-label={t('viewMode')}
        className='inline-flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.03] p-1'
      >
        {viewOptions.map((option) => {
          const Icon = option.icon;
          const active = view === option.value;
          return (
            <Link
              key={option.value}
              href={buildCatalogHref(currentPath, { sort, view: option.value, tag })}
              aria-current={active ? 'true' : undefined}
              className={itemClassName(active)}
            >
              <Icon className='size-3.5' aria-hidden='true' />
              {option.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
