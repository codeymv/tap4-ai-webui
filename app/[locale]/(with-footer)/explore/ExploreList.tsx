import { getCatalogSummary, listTools } from '@/db/queries';

import { parseSort, parseView, sortToOrder } from '@/lib/catalog';
import SearchForm from '@/components/home/SearchForm';
import BasePagination from '@/components/page/BasePagination';
import IntentLinks from '@/components/seo/IntentLinks';
import ToolToolbar from '@/components/webNav/ToolToolbar';
import WebNavCardList from '@/components/webNav/WebNavCardList';

import { TagList } from '../(home)/Tag';

const WEB_PAGE_SIZE = 12;

export default async function ExploreList({
  pageNum,
  sort: rawSort,
  view: rawView,
}: {
  pageNum?: string;
  sort?: string;
  view?: string;
}) {
  const currentPage = pageNum ? Number(pageNum) : 1;
  const sort = parseSort(rawSort);
  const view = parseView(rawView, 'grid');

  // start and end
  const start = (currentPage - 1) * WEB_PAGE_SIZE;

  const [summary, navigationList] = await Promise.all([
    getCatalogSummary(),
    listTools({ limit: WEB_PAGE_SIZE, offset: start, order: sortToOrder(sort) }),
  ]);
  const categoryList = summary.categories || [];
  const count = summary.totalTools;
  const categoryTitles = Object.fromEntries(categoryList.map((item) => [item.name, item.title]));
  const currentPath = currentPage > 1 ? `/explore/page/${currentPage}` : '/explore';

  return (
    <>
      <div className='flex w-full items-center justify-center'>
        <SearchForm size='lg' className='max-w-2xl' />
      </div>
      <div className='mb-6 mt-6 w-full'>
        <TagList
          data={categoryList!.map((item) => ({
            id: String(item.id),
            name: item.title,
            href: `/category/${item.name}`,
          }))}
        />
      </div>
      <div className='mb-8 w-full'>
        <IntentLinks />
      </div>
      <div className='w-full'>
        <ToolToolbar sort={sort} view={view} currentPath={currentPath} firstPagePath='/explore' className='mb-6' />
        <WebNavCardList dataList={navigationList!} categoryTitles={categoryTitles} view={view} />
        <BasePagination
          currentPage={currentPage}
          pageSize={WEB_PAGE_SIZE}
          total={count!}
          route='/explore'
          subRoute='/page'
          searchParamsKeys={['sort', 'view']}
          className='my-8 lg:my-12'
        />
      </div>
    </>
  );
}
