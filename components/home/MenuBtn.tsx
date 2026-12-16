'use client';

import { cn } from '@/lib/utils';

function BarItem({ className }: { className: string }) {
  return (
    <span
      className={cn(
        'absolute left-0 top-0 block h-[2px] w-[18px] rounded-full bg-white transition duration-300 ease-in-out',
        className,
      )}
    />
  );
}

export default function MenuBtn({
  open,
  onClick,
}: {
  open: boolean;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type='button'
      className='relative flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors hover:bg-white/10'
      onClick={onClick}
    >
      <div className='relative block h-4 w-[18px]'>
        <BarItem className={open ? 'top-1/2 rotate-45' : 'top-[3px]'} />
        <BarItem className={open ? 'top-1/2 opacity-0' : 'top-1/2 -translate-y-1/2'} />
        <BarItem className={open ? 'top-1/2 -rotate-45' : 'bottom-[3px] top-auto'} />
      </div>
      <span className='sr-only'>menu</span>
    </button>
  );
}
