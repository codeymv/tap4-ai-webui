import { countTools, listCategories, listTools } from '@/db/queries';

import SearchForm from '@/components/home/SearchForm';
import BasePagination from '@/components/page/BasePagination';
import WebNavCardList from '@/components/webNav/WebNavCardList';

import { TagList } from '../(home)/Tag';

const WEB_PAGE_SIZE = 12;

export default async function ExploreList({ pageNum }: { pageNum?: string }) {
  const currentPage = pageNum ? Number(pageNum) : 1;

  // start and end
  const start = (currentPage - 1) * WEB_PAGE_SIZE;

  const [categoryList, navigationList, count] = await Promise.all([
    listCategories(),
    listTools({ limit: WEB_PAGE_SIZE, offset: start, order: 'collection_time_desc' }),
    countTools(),
  ]);
  const categoryTitles = Object.fromEntries((categoryList || []).map((item) => [item.name, item.title]));

  return (
    <>
      <div className='flex w-full items-center justify-center'>
        <SearchForm size='lg' className='max-w-2xl' />
      </div>
      <div className='mb-8 mt-6 w-full'>
        <TagList
          data={categoryList!.map((item) => ({
            id: String(item.id),
            name: item.title,
            href: `/category/${item.name}`,
          }))}
        />
      </div>
      <div className='w-full'>
        <WebNavCardList dataList={navigationList!} categoryTitles={categoryTitles} />
        <BasePagination
          currentPage={currentPage}
          pageSize={WEB_PAGE_SIZE}
          total={count!}
          route='/explore'
          subRoute='/page'
          className='my-8 lg:my-12'
        />
      </div>
    </>
  );
}
