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
  compact = false,
  error,
  returnTo,
}: {
  clientId?: string;
  compact?: boolean;
  error?: string;
  returnTo: string;
}) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const prompted = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | undefined>(error ? ERROR_KEYS[error] : undefined);

  const start = async (signal: AbortSignal) => {
    const response = await fetch('/api/auth/google/one-tap/start', {
      credentials: 'same-origin',
      method: 'POST',
      signal,
    });
    if (!response.ok) throw new Error('one_tap_start_failed');
    const body = (await response.json()) as { nonce?: string };
    if (!body.nonce) throw new Error('one_tap_nonce_missing');
    return { nonce: body.nonce };
  };

  const signIn = async ({ credential, nonce }: { credential: string; nonce: string }) => {
    setBusy(true);
    try {
      const response = await fetch('/api/auth/google/one-tap/finish', {
        body: JSON.stringify({ credential, nonce }),
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });
      if (!response.ok) {
        setFailure('failed');
        return false;
      }
      router.replace(returnTo);
      router.refresh();
      return true;
    } catch {
      setFailure('failed');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        compact ? 'flex flex-col gap-3' : 'glass-panel flex w-full max-w-md flex-col gap-5 rounded-3xl p-6 shadow-card'
      }
    >
      {!compact && (
        <div>
          <h2 className='text-lg font-semibold text-white'>{t('signInTitle')}</h2>
          <p className='mt-1 text-sm leading-6 text-white/60'>{t('signInDescription')}</p>
        </div>
      )}
      {failure && (
        <p
          role='alert'
          className='rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200'
        >
          {t(`errors.${failure}`)}
        </p>
      )}
      {clientId && (
        <div className='flex justify-center'>
          <GoogleOneTap
            busy={busy}
            clientId={clientId}
            prompted={prompted}
            retry={t('retryOneTap')}
            showButton
            showPrompt
            signIn={signIn}
            start={start}
          />
        </div>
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
