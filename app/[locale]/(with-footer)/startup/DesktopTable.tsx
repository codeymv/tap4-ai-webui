import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { STARTUP_LIST } from '@/lib/constants';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import PriceItem from './PriceItem';
import TagItem from './TagItem';

export default function DesktopTable() {
  const t = useTranslations('Startup.table');

  return (
    <div className='mb-10 hidden w-full lg:block'>
      <Table className='border-separate border-spacing-y-2'>
        <TableHeader>
          <TableRow className='h-12 border-none bg-white/[0.04] hover:bg-white/[0.04]'>
            <TableHead className='w-[110px] rounded-l-xl px-5 text-xs font-semibold uppercase tracking-wider text-white/60'>
              {t('da')}
            </TableHead>
            <TableHead className='w-[240px] px-5 text-xs font-semibold uppercase tracking-wider text-white/60'>
              {t('website')}
            </TableHead>
            <TableHead className='w-[240px] px-5 text-xs font-semibold uppercase tracking-wider text-white/60'>
              {t('tags')}
            </TableHead>
            <TableHead className='w-[180px] px-5 text-xs font-semibold uppercase tracking-wider text-white/60'>
              {t('price')}
            </TableHead>
            <TableHead className='w-[120px] rounded-r-xl px-5 text-xs font-semibold uppercase tracking-wider text-white/60'>
              {t('submission')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {STARTUP_LIST.map((item) => (
            <TableRow
              key={`${item.Website}-${item.DA}`}
              className='h-16 border border-none border-white/[0.08] bg-white/[0.02] transition-colors hover:border-brand/30 hover:bg-white/[0.06]'
            >
              <TableCell className='rounded-l-xl px-5 py-4'>
                <span className='inline-flex size-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.02] text-sm font-semibold text-white/80'>
                  {item.DA}
                </span>
              </TableCell>
              <TableCell className='px-5 py-4 text-base font-medium text-white'>{item.Website}</TableCell>
              <TableCell className='px-5 py-4'>
                <div className='flex flex-wrap gap-1.5'>
                  {item.Tag ? item.Tag.split(',').map((tag) => <TagItem key={tag} title={tag} />) : null}
                </div>
              </TableCell>
              <TableCell className='px-5 py-4'>
                <PriceItem title={item.Price} isFree={item.Price.toLowerCase() === 'free'} />
              </TableCell>
              <TableCell className='rounded-r-xl px-5 py-4'>
                <a
                  href={item.URL}
                  target='_blank'
                  rel='noreferrer'
                  className='flex-center size-10 rounded-xl border border-white/[0.08] bg-white/[0.02] text-white/60 transition-colors hover:text-white'
                >
                  <ArrowUpRight className='size-4' />
                  <span className='sr-only'>{item.Website}</span>
                </a>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
