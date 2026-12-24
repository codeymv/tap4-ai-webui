'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useRouter } from '@/app/navigation';

import GoogleOneTap from './GoogleOneTap';

const ERROR_KEYS: Record<string, string> = {
  failed: 'failed',
  rate_limited: 'rateLimited',
  unavailable: 'unavailable',
};

export default function SignInPanel({
  clientId,
  error,
  returnTo,
}: {
  clientId?: string;
  error?: string;
  returnTo: string;
}) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const prompted = useRef(false);
  const [busy, setBusy] = useState(false);
  const failure = error ? ERROR_KEYS[error] : undefined;

  return (
    <div className='glass-panel flex w-full max-w-md flex-col gap-5 rounded-3xl p-6 shadow-card'>
      <div>
        <h2 className='text-lg font-semibold text-white'>{t('signInTitle')}</h2>
        <p className='mt-1 text-sm leading-6 text-white/60'>{t('signInDescription')}</p>
      </div>
      {failure && (
        <p
          role='alert'
          className='rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200'
        >
          {t(`errors.${failure}`)}
        </p>
      )}
      {clientId && (
        <GoogleOneTap
          busy={busy}
          clientId={clientId}
          onSignedIn={() => {
            setBusy(true);
            router.replace(returnTo);
            router.refresh();
          }}
          prompted={prompted}
          retry={t('retryOneTap')}
          showButton={false}
          showPrompt
        />
      )}
      <a
        className='flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60'
        href={`/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`}
      >
        <svg aria-hidden='true' className='size-4' viewBox='0 0 24 24'>
          <path
            d='M21.35 11.1H12v2.98h5.35c-.23 1.42-1.65 4.17-5.35 4.17a6 6 0 1 1 0-12c1.88 0 3.14.8 3.86 1.49l2.64-2.55A9.98 9.98 0 0 0 12 2a10 10 0 1 0 0 20c5.77 0 9.58-4.06 9.58-9.78 0-.66-.07-1.16-.23-1.12Z'
            fill='#4285F4'
          />
        </svg>
        {t('continueWithGoogle')}
      </a>
    </div>
  );
}
