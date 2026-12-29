'use client';

/* eslint-disable react/jsx-props-no-spreading */
import { useCallback, useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FORM_PLACEHOLDER } from '@/lib/constants';
import type { SubmitBrowseItem } from '@/lib/submit-browse';
import { trackSubmitBrowseEvent } from '@/lib/submit-browse-events';
import { parseSubmitDraft, serializeSubmitDraft, SUBMIT_DRAFT_KEY } from '@/lib/submit-draft';
import buildSubmissionBody from '@/lib/submit-payload';
import { PRIMARY_BUTTON, SURFACE } from '@/lib/ui-styles';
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
import useAuthStatus from '@/components/auth/useAuthStatus';
import Spinning from '@/components/Spinning';
import SubmitBrowseSteps from '@/components/submit/SubmitBrowseSteps';
import { useRouter } from '@/app/navigation';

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
  browseItems,
  className,
  clientId,
  signedIn,
}: {
  browseItems: SubmitBrowseItem[];
  className?: string;
  clientId?: string;
  signedIn: boolean;
}) {
  const t = useTranslations('Submit');
  const authT = useTranslations('Auth');
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [locallySignedIn, setLocallySignedIn] = useState(false);
  const [browseCount, setBrowseCount] = useState(0);
  const { signedIn: clientSignedIn } = useAuthStatus();
  const isSignedIn = signedIn || locallySignedIn || clientSignedIn;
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

  const sendSubmission = useCallback(
    async (values: FormValues) => {
      const response = await fetch('/api/submit', {
        body: JSON.stringify(buildSubmissionBody(values)),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });
      if (response.status === 401) {
        toast.error(authT('signInRequired'));
        window.location.assign('/sign-in?returnTo=/submit');
        return;
      }
      if (!response.ok) {
        toast.error(response.status === 400 ? t('invalidSubmission') : t('networkError'));
        return;
      }
      const data = (await response.json().catch(() => null)) as { created?: boolean } | null;
      if (data?.created === false) {
        toast.info(t('alreadyListed'));
        return;
      }
      removeDraft();
      form.reset({ website: '', url: '' });
      toast.success(t('success'));
      router.replace('/dashboard');
      router.refresh();
    },
    [authT, form, router, t],
  );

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
          if (settled) return;
          if (!credential) {
            finish(false);
            return;
          }
          verifyOneTapCredential({ credential, nonce }).then((ok) => {
            if (ok) {
              setLocallySignedIn(true);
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
    trackSubmitBrowseEvent('submit_submit_with_browse_count', {
      browse_count: browseCount,
      browse_total: browseItems.length,
    });
    writeDraft(values);
    setLoading(true);
    try {
      if (!isSignedIn && !(await promptOneTap())) {
        window.location.assign('/sign-in?returnTo=/submit');
        return;
      }
      await sendSubmission(values);
    } catch (error) {
      toast.error(t('networkError'));
    } finally {
      setLoading(false);
    }
  };

  const inputClassName =
    'h-11 w-full rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 text-sm text-white placeholder:text-white/45 focus-visible:border-white/25 focus-visible:outline-none focus-visible:ring-0';

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn(SURFACE, 'my-8 flex w-full max-w-lg flex-col gap-5 p-5 lg:p-6', className)}
      >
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
        <SubmitBrowseSteps items={browseItems} onProgressChange={setBrowseCount} />
        <button className={cn(PRIMARY_BUTTON, 'w-full')} disabled={loading} type='submit'>
          {loading ? (
            <>
              <Spinning className='size-5' />
              {t('submitting')}
            </>
          ) : (
            t('submit')
          )}
        </button>
      </form>
    </Form>
  );
}
