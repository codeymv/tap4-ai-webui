import { useTranslations } from 'next-intl';

import { buildFaqEntries } from '@/lib/faq';

export default function Faq() {
  const t = useTranslations('Faq');

  const entries = buildFaqEntries((key) => t(key));

  return (
    <section className='mx-auto w-full max-w-pc px-4 py-12 lg:px-6 lg:py-16'>
      <div className='mb-8 flex flex-col items-center gap-3 text-center'>
        <span className='rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-white/60'>
          FAQ
        </span>
        <h2 className='text-gradient text-2xl font-bold tracking-tight lg:text-3xl'>{t('title')}</h2>
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {entries.map((entry, index) => (
          <div
            key={entry.question}
            className='card-surface rounded-2xl p-5 transition-colors hover:border-white/[0.14] lg:p-6'
          >
            <div className='flex items-start gap-3'>
              <span className='flex size-7 shrink-0 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-xs font-semibold text-brand-light'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className='pt-0.5 text-base font-semibold leading-6 text-white'>{entry.question}</h3>
            </div>
            <div className='mt-3 space-y-1.5 pl-10'>
              {entry.answers.map((answer) => (
                <p key={answer} className='text-sm leading-6 text-white/60'>
                  {answer}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
