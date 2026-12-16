import { useTranslations } from 'next-intl';

type FaqEntry = {
  question: string;
  answers: string[];
};

export default function Faq() {
  const t = useTranslations('Faq');

  const entries: FaqEntry[] = [
    { question: t('1.question'), answers: [t('1.answer')] },
    { question: t('2.question'), answers: [t('2.answer-1'), t('2.answer-2'), t('2.answer-3')] },
    { question: t('3.question'), answers: [t('3.answer-1'), t('3.answer-2')] },
    { question: t('4.question'), answers: [t('4.answer')] },
    { question: t('5.question'), answers: [t('5.answer')] },
    { question: t('6.question'), answers: [t('6.answer')] },
    { question: t('7.question'), answers: [t('7.answer')] },
    { question: t('8.question'), answers: [t('8.answer')] },
    { question: t('9.question'), answers: [t('9.answer')] },
    { question: t('10.question'), answers: [t('10.answer')] },
  ];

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
