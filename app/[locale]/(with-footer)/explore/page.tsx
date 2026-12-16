import { parseSort, parseView } from '@/lib/catalog';
import { RevalidateOneHour } from '@/lib/constants';

import ExploreList from './ExploreList';

export const revalidate = RevalidateOneHour * 6;

export default function Page({ searchParams }: { searchParams?: { sort?: string; view?: string } }) {
  return <ExploreList sort={parseSort(searchParams?.sort)} view={parseView(searchParams?.view, 'grid')} />;
}
