import { Fragment } from 'react';
import { Home } from 'lucide-react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Link } from '@/app/navigation';

export default function ExploreBreadcrumb({
  linkList,
}: {
  linkList: { href?: string; title: string; isLast?: boolean }[];
}) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {linkList.map((item) => (
          <Fragment key={item.href || item.title}>
            <BreadcrumbItem>
              {!item.isLast && (
                <Link
                  href={item.href || '/'}
                  className='flex items-center gap-1 text-white/60 transition-colors hover:text-white'
                >
                  {item.href === '/' && <Home className='size-4' />}
                  {item.title}
                </Link>
              )}
              {item.isLast && <BreadcrumbPage className='text-white/80'>{item.title}</BreadcrumbPage>}
            </BreadcrumbItem>
            {!item.isLast && <BreadcrumbSeparator className='text-white/25' />}
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
