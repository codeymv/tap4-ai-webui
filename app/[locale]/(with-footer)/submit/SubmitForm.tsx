'use client';

/* eslint-disable react/jsx-props-no-spreading */
import { useCallback, useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FORM_PLACEHOLDER, WEBSITE_EXAMPLE } from '@/lib/constants';
import { parseSubmitDraft, serializeSubmitDraft, SUBMIT_DRAFT_KEY } from '@/lib/submit-draft';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  disableGoogleAutoSelect,
  loadIdentity,
  notifyAuthChanged,
  requestOneTapChallenge,
  verifyOneTapCredential,
  type GoogleIdentity,
  type OneTapNotification,
} from '@/components/auth/one-tap-client';
import Spinning from '@/components/Spinning';

const FormSchema = z.object({
  website: z.string(),
  url: z.string().url(),
});

type FormValues = z.infer<typeof FormSchema>;

function writeDraft(values: FormValues) {
  try {
    if (!values.website && !values.url) {
      window.sessionStorage.removeItem(SUBMIT_DRAFT_KEY);
      return;
    }
    window.sessionStorage.setItem(SUBMIT_DRAFT_KEY, serializeSubmitDraft({ name: values.website, url: values.url }));
  } catch {
    // Session storage is best-effort; the sign-in fallback still preserves values in the current tab.
  }
}

function removeDraft() {
  try {
    window.sessionStorage.removeItem(SUBMIT_DRAFT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export default function SubmitForm({
  className,
  clientId,
  signedIn,
}: {
  className?: string;
  clientId?: string;
  signedIn: boolean;
}) {
  const t = useTranslations('Submit');
  const authT = useTranslations('Auth');

  const [loading, setLoading] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { website: '', url: '' },
  });

  useEffect(() => {
    try {
      const draft = parseSubmitDraft(window.sessionStorage.getItem(SUBMIT_DRAFT_KEY));
      if (draft && (draft.name || draft.url)) {
        form.reset({ website: draft.name, url: draft.url });
        setDraftRestored(true);
      }
    } catch {
      // Ignore storage errors.
    }
  }, [form]);

  useEffect(() => {
    const subscription = form.watch(() => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => writeDraft(form.getValues()), 200);
    });
    return () => {
      subscription.unsubscribe();
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [form]);

  const sendSubmission = useCallback(async () => {
    const response = await fetch('/api/submit', {
      body: JSON.stringify(form.getValues()),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
    if (response.status === 401) {
      window.location.assign('/sign-in?returnTo=/submit');
      return;
    }
    if (!response.ok) throw new Error('submit_failed');
    removeDraft();
    setDraftRestored(false);
    toast.success(t('success'));
    form.reset({ website: '', url: '' });
  }, [form, t]);

  const promptOneTap = useCallback(async (): Promise<boolean> => {
    if (!clientId) return false;
    let id: GoogleIdentity;
    let nonce: string;
    try {
      id = await loadIdentity();
      ({ nonce } = await requestOneTapChallenge());
    } catch {
      return false;
    }

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timeout: ReturnType<typeof setTimeout>;
      const finish = (ok: boolean, cancelPrompt = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (cancelPrompt) {
          try {
            id.cancel();
          } catch {
            // Ignore cancellation errors.
          }
        }
        resolve(ok);
      };
      timeout = setTimeout(() => finish(false, true), 8000);
      id.initialize({
        auto_select: false,
        callback: ({ credential }) => {
          if (!credential) {
            finish(false);
            return;
          }
          verifyOneTapCredential({ credential, nonce }).then((ok) => {
            if (ok) {
              notifyAuthChanged();
              disableGoogleAutoSelect();
              finish(true);
            } else {
              finish(false);
            }
          });
        },
        client_id: clientId,
        nonce,
      });
      id.prompt((notification: OneTapNotification) => {
        if (notification.isNotDisplayed() || notification.isSkipped() || notification.isDismissed()) {
          finish(false);
        }
      });
    });
  }, [clientId]);

  const onSubmit = async (values: FormValues) => {
    writeDraft(values);
    setLoading(true);
    try {
      if (!signedIn && !(await promptOneTap())) {
        window.location.assign('/sign-in?returnTo=/submit');
        return;
      }
      await sendSubmission();
    } catch (error) {
      toast.error(t('networkError'));
    } finally {
      setLoading(false);
    }
  };

  const inputClassName =
    'h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/60 focus-visible:border-brand/60 focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-0';

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn(
          'glass-panel my-8 flex w-full max-w-lg flex-col gap-6 rounded-3xl p-5 shadow-card lg:p-8',
          className,
        )}
      >
        {draftRestored && (
          <p
            role='status'
            className='rounded-xl border border-brand/25 bg-brand/10 px-3.5 py-2.5 text-xs text-white/75'
          >
            {authT('draftRestored')}
          </p>
        )}
        <div className='space-y-4'>
          <FormField
            control={form.control}
            name='website'
            render={({ field }) => (
              <FormItem className='space-y-1.5'>
                <FormLabel className='text-sm text-white/70'>{t('website')}</FormLabel>
                <FormControl>
                  <Input placeholder='GetAITools' className={inputClassName} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='url'
            render={({ field }) => (
              <FormItem className='space-y-1.5'>
                <FormLabel className='text-sm text-white/70'>{t('url')}</FormLabel>
                <FormControl>
                  <Input placeholder={FORM_PLACEHOLDER} className={inputClassName} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className='flex flex-col gap-4'>
          <button
            type='submit'
            disabled={loading}
            className={cn(
              'flex-center h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] text-center text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D]',
              loading && 'cursor-not-allowed opacity-70',
            )}
          >
            {loading ? <Spinning className='size-5' /> : t('submit')}
          </button>
          {!signedIn && <p className='text-xs leading-5 text-white/55'>{authT('submitHint')}</p>}
          <p className='text-xs leading-5 text-white/60'>
            {t('add')} <span className='text-white/70'>{WEBSITE_EXAMPLE}</span> {t('text')}
          </p>
        </div>
      </form>
    </Form>
  );
}
