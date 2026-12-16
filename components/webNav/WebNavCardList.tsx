/* eslint-disable react/jsx-props-no-spreading */
import type { WebNavigation } from '@/db/types';

import { ToolView } from '@/lib/catalog';

import WebNavCard from './WebNavCard';
import WebNavRow from './WebNavRow';

export default function WebNavCardList({
  dataList,
  categoryTitles,
  view = 'grid',
  expandable = false,
}: {
  dataList: WebNavigation[];
  categoryTitles?: Record<string, string>;
  view?: ToolView;
  expandable?: boolean;
}) {
  if (view === 'list') {
    return (
      <div className='flex flex-col gap-3'>
        {dataList.map((item) => (
          <WebNavRow
            key={item.id}
            {...item}
            categoryLabel={categoryTitles?.[item.category_name]}
            expandable={expandable}
          />
        ))}
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
      {dataList.map((item) => (
        <WebNavCard key={item.id} {...item} categoryLabel={categoryTitles?.[item.category_name]} />
      ))}
    </div>
  );
}
