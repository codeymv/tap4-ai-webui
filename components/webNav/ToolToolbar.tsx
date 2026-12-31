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

  const sortOptions: { value: ToolSort; label: string }[] = [
    { value: 'latest', label: t('sortLatest') },
    { value: 'top', label: t('sortTopRated') },
  ];
  const viewOptions: { value: ToolView; label: string }[] = [
    { value: 'grid', label: t('viewGrid') },
    { value: 'list', label: t('viewList') },
  ];

  const itemClassName = (active: boolean) =>
    cn(
      'inline-flex h-9 items-center rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
      active ? 'bg-white/[0.08] text-white' : 'text-white/55 hover:text-white',
    );

  return (
    <div
      className={cn('flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.08] py-2', className)}
    >
      <div aria-label={t('sortBy')} className='inline-flex items-center gap-1' role='group'>
        {sortOptions.map((option) => (
          <Link
            aria-current={sort === option.value ? 'true' : undefined}
            className={itemClassName(sort === option.value)}
            data-analytics-type='catalog_control'
            data-analytics-location='catalog_control'
            data-control-type='sort'
            data-control-value={option.value}
            href={buildCatalogHref(firstPagePath, { sort: option.value, view, tag })}
            key={option.value}
          >
            {option.label}
          </Link>
        ))}
      </div>
      <div aria-label={t('viewMode')} className='inline-flex items-center gap-1' role='group'>
        {viewOptions.map((option) => (
          <Link
            aria-current={view === option.value ? 'true' : undefined}
            className={itemClassName(view === option.value)}
            data-analytics-type='catalog_control'
            data-analytics-location='catalog_control'
            data-control-type='view'
            data-control-value={option.value}
            href={buildCatalogHref(currentPath, { sort, view: option.value, tag })}
            key={option.value}
          >
            {option.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
