'use client';

export default function MenuBtn({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      aria-controls='mobile-navigation-drawer'
      aria-expanded={open}
      aria-label='Menu'
      className='flex size-10 items-center justify-center rounded-lg border border-white/[0.08] text-white/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50'
      onClick={onClick}
      type='button'
    >
      <span className='relative block h-3 w-4'>
        <span
          className={`absolute left-0 block h-[2px] w-4 rounded-lg bg-current ${open ? 'top-1/2 -translate-y-1/2 rotate-45' : 'top-0'}`}
        />
        <span
          className={`absolute left-0 top-1/2 block h-[2px] w-4 -translate-y-1/2 rounded-lg bg-current ${open ? 'opacity-0' : 'opacity-100'}`}
        />
        <span
          className={`absolute left-0 block h-[2px] w-4 rounded-lg bg-current ${open ? 'top-1/2 -translate-y-1/2 -rotate-45' : 'bottom-0'}`}
        />
      </span>
    </button>
  );
}
