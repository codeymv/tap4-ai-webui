import { notFound } from 'next/navigation';
import { listTools } from '@/db/queries';

import { InfoPageSize } from '@/lib/constants';
import decodeRouteParam from '@/lib/route-param';

import Results from '../../Results';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: { locale: string; search: string; pageNum: string } }) {
  const currentPage = Number(params.pageNum);
  if (!Number.isInteger(currentPage) || currentPage < 2) notFound();

  const query = decodeRouteParam(params.search);
  if (!query) notFound();

  const dataList = await listTools({
    searchDetail: query,
    limit: InfoPageSize,
    offset: (currentPage - 1) * InfoPageSize,
    order: 'id_desc',
  });
  if (!dataList.length) notFound();

  return <Results locale={params.locale} query={query} currentPage={currentPage} dataList={dataList} />;
}
