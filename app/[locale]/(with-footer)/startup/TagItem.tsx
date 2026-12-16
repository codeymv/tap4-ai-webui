export default function TagItem({ title }: { title: string }) {
  return (
    <div className='w-fit rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/55'>
      {title}
    </div>
  );
}
