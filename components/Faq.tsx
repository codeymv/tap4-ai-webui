import { useTranslations } from 'next-intl';

import { buildFaqEntries } from '@/lib/faq';

export default function Faq() {
  const t = useTranslations('Faq');
  const entries = buildFaqEntries((key) => t(key));

  return (
    <section className='mx-auto w-full max-w-pc px-4 py-12 lg:px-6'>
      <h2 className='text-xl font-bold text-white'>{t('title')}</h2>
      <div className='mt-4 border-t border-white/[0.08]'>
        {entries.map((entry) => (
          <details className='border-b border-white/[0.08]' key={entry.question}>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium text-white/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 [&::-webkit-details-marker]:hidden'>
              {entry.question}
              <span className='shrink-0 text-white/45' aria-hidden='true'>
                +
              </span>
            </summary>
            <div className='space-y-2 pb-4 text-sm leading-6 text-white/60'>
              {entry.answers.map((answer) => (
                <p key={answer}>{answer}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
