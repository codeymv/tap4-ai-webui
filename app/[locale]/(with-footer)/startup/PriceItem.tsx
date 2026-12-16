import { cn } from '@/lib/utils';

export default function PriceItem({ title, isFree }: { title: string; isFree: boolean }) {
  return (
    <div
      className={cn(
        'flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-white/55',
        isFree && 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
      )}
    >
      <div className={cn('size-1.5 rounded-full bg-white/40', isFree && 'bg-emerald-400')} />
      {title}
    </div>
  );
}
