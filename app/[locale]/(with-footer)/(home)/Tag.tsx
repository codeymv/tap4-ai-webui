import { cn } from '@/lib/utils';
import { Link } from '@/app/navigation';

export function TagItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-white/[0.08] bg-white/[0.02] px-3.5 text-xs font-medium text-white/65 transition-colors hover:text-white',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function TagLink({ name, href }: { name: string; href: string }) {
  return (
    <Link
      href={href}
      title={name}
      data-analytics-type='catalog_control'
      data-analytics-location='category_tag'
      data-control-type='category'
      data-control-value={name}
    >
      <TagItem>{name}</TagItem>
    </Link>
  );
}

export function TagList({
  data,
  className,
}: {
  data: { name: string; href: string; id: string }[];
  className?: string;
}) {
  return (
    <ul
      className={cn(
        'no-scrollbar flex max-w-full flex-1 items-center gap-2 overflow-auto py-1 lg:flex-wrap lg:justify-center lg:overflow-visible',
        className,
      )}
    >
      {data.map((item) => (
        <li className='shrink-0' key={item.href}>
          <TagLink href={item.href} name={item.name} />
        </li>
      ))}
    </ul>
  );
}
