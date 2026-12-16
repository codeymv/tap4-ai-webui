import { Link } from '@/app/navigation';

export function TagItem({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.04] px-4 text-xs font-medium text-white/65 transition-all hover:border-brand/50 hover:bg-brand/15 hover:text-white'>
      {children}
    </div>
  );
}

export function TagLink({ name, href }: { name: string; href: string }) {
  return (
    <Link href={href} title={name}>
      <TagItem>{name}</TagItem>
    </Link>
  );
}

export function TagList({ data }: { data: { name: string; href: string; id: string }[] }) {
  return (
    <ul className='no-scrollbar flex max-w-full flex-1 items-center gap-2 overflow-auto py-1 lg:flex-wrap lg:justify-center lg:overflow-visible'>
      {data.map((item) => (
        <li key={item.href} className='shrink-0'>
          <TagLink name={item.name} href={item.href} />
        </li>
      ))}
    </ul>
  );
}
