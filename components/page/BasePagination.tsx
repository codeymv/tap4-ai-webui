'use client';

import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Pagination from 'rc-pagination';

import { cn } from '@/lib/utils';
import { objToQueryStr } from '@/lib/utils/stringUtils';
import { Link } from '@/app/navigation';

type BasePaginationProps = {
  route: string;
  subRoute?: string;
  currentPage: number;
  pageSize: number;
  firstPageRoute?: string;
  total: number;
  searchParamsKeys?: string[];
  className?: string;
};

function LinkTag({
  className,
  title,
  href,
  children,
  ariaCurrent,
  analyticsType,
  targetPage,
  currentPage,
}: {
  className?: string;
  title: string;
  href: string;
  children: React.ReactNode;
  ariaCurrent?: 'page';
  analyticsType?: string;
  targetPage?: string;
  currentPage?: number;
}) {
  return (
    <Link
      href={href}
      title={title}
      aria-current={ariaCurrent}
      data-analytics-type={analyticsType}
      data-target-page={targetPage}
      data-current-page={currentPage}
      data-analytics-location={analyticsType ? 'pagination' : undefined}
      className={cn(
        'flex-center size-9 rounded-lg border border-white/[0.08] bg-white/[0.02] text-sm text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
        className,
      )}
    >
      {children}
    </Link>
  );
}

function itemRender({
  page,
  type,
  element,
  route,
  currentPage,
}: {
  page: number;
  type: 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next';
  element: React.ReactNode;
  route: string;
  currentPage: number;
}) {
  if (type === 'page') {
    return (
      <LinkTag
        href={route}
        title={page.toString()}
        ariaCurrent={page === currentPage ? 'page' : undefined}
        analyticsType='pagination'
        targetPage={page.toString()}
        currentPage={currentPage}
        className={page === currentPage ? 'bg-brand text-white' : ''}
      >
        {page}
      </LinkTag>
    );
  }
  if (type === 'prev') {
    return (
      <LinkTag
        href={route}
        title={type}
        analyticsType='pagination'
        targetPage={(currentPage - 1).toString()}
        currentPage={currentPage}
      >
        <ChevronLeft className='h-4 w-4' />
      </LinkTag>
    );
  }
  if (type === 'next') {
    return (
      <LinkTag
        href={route}
        title={type}
        analyticsType='pagination'
        targetPage={(currentPage + 1).toString()}
        currentPage={currentPage}
      >
        <ChevronRight className='h-4 w-4' />
      </LinkTag>
    );
  }
  if (type === 'jump-prev' || type === 'jump-next') {
    return <div className='flex size-9 items-center justify-center text-white/60'>...</div>;
  }
  return element;
}

export default function BasePagination({
  route,
  subRoute = '',
  firstPageRoute,
  currentPage,
  pageSize,
  total,
  searchParamsKeys,
  className,
}: BasePaginationProps) {
  const searchParams = useSearchParams();

  const getRoute = (nextNum: number): string => {
    let routeStr = `${route}${subRoute}/${nextNum}`;

    if (nextNum === 1 || nextNum === 0) {
      routeStr = firstPageRoute || route;
    }

    const searchParamsObj: Record<string, string | null> = {};
    searchParamsKeys?.forEach((key) => {
      searchParamsObj[key] = searchParams.get(key);
    });

    return objToQueryStr(routeStr, searchParamsObj);
  };

  return (
    <Pagination
      className={cn('[&>li]:flex-center flex items-center justify-center gap-2', className)}
      pageSize={pageSize}
      defaultCurrent={currentPage}
      total={total}
      showLessItems
      itemRender={(page, type, element) => itemRender({ page, type, element, route: getRoute(page), currentPage })}
      locale={{
        next_page: 'next',
        prev_page: 'prev',
      }}
      prevIcon={<ChevronLeft className='h-4 w-4' />}
      nextIcon={<ChevronRight className='h-4 w-4' />}
    />
  );
}
