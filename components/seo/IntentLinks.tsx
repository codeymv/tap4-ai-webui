import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import { cn } from '@/lib/utils';
import { Link } from '@/app/navigation';

export default function IntentLinks({
  locale = 'en',
  limit,
  className,
}: {
  locale?: string;
  limit?: number;
  className?: string;
}) {
  const intentLocale = getIntentLocale(locale);
  const links = limit ? intentPages.slice(0, limit) : intentPages;

  return (
    <nav aria-label='Best AI tools guides' className={cn('flex flex-wrap justify-center gap-2', className)}>
      {links.map((intent) => (
        <Link
          key={intent.slug}
          href={`/best/${intent.slug}`}
          className='rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/70 transition-colors hover:border-brand/40 hover:bg-brand/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 sm:text-sm'
        >
          {intent.labels[intentLocale]}
        </Link>
      ))}
    </nav>
  );
}
