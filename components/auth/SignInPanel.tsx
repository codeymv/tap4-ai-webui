'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { PRIMARY_BUTTON, SURFACE } from '@/lib/ui-styles';
import { cn } from '@/lib/utils';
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
    <div className={`${SURFACE} flex w-full max-w-md flex-col gap-4 p-6`}>
      <h1 className='text-xl font-semibold text-white'>{t('signInTitle')}</h1>
      {failure && (
        <p className='rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200' role='alert'>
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
        className={cn(PRIMARY_BUTTON, 'w-full')}
        href={`/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`}
      >
        {t('continueWithGoogle')}
      </a>
    </div>
  );
}
