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
    <nav aria-label='Popular searches' className={cn('flex flex-wrap gap-x-5 gap-y-2', className)}>
      {links.map((intent) => (
        <Link
          className='text-sm text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
          href={`/best/${intent.slug}`}
          key={intent.slug}
        >
          {intent.labels[intentLocale]}
        </Link>
      ))}
    </nav>
  );
}
