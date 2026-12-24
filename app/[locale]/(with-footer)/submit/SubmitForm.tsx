'use client';

/* eslint-disable react/jsx-props-no-spreading */
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FORM_PLACEHOLDER, WEBSITE_EXAMPLE } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import SignInPanel from '@/components/auth/SignInPanel';
import SignOutButton from '@/components/auth/SignOutButton';
import Spinning from '@/components/Spinning';

const FormSchema = z.object({
  website: z.string(),
  url: z.string().url(),
});

export default function SubmitForm({
  className,
  clientId,
  initialWebsite = '',
  initialUrl = '',
  updateMode = false,
  user,
}: {
  className?: string;
  clientId?: string;
  initialWebsite?: string;
  initialUrl?: string;
  updateMode?: boolean;
  user?: { displayName: string | null; email: string | null } | null;
}) {
  const t = useTranslations('Submit');
  const authT = useTranslations('Auth');

  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      website: initialWebsite,
      url: initialUrl,
    },
  });

  const onSubmit = async (formData: z.infer<typeof FormSchema>) => {
    const errMsg = t('networkError');
    try {
      setLoading(true);
      const response = await fetch('/api/submit', {
        body: JSON.stringify({ name: formData.website, url: formData.url }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });
      if (response.status === 401) {
        toast.error(authT('signInRequired'));
        return;
      }
      if (!response.ok) throw new Error();
      toast.success(t('success'));
      form.reset();
    } catch (error) {
      toast.error(errMsg);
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
        {user ? (
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white/70'>
            <span>
              {authT('signedInBody', { account: user.displayName || user.email || 'Google account' })}{' '}
              <a className='text-brand-light hover:underline' href='/account'>
                {authT('mySubmissions')}
              </a>
            </span>
            <SignOutButton className='rounded-lg border border-white/10 px-2.5 py-1 text-xs text-white/70 transition hover:bg-white/10 hover:text-white' />
          </div>
        ) : (
          <div className='space-y-3'>
            <p className='text-sm text-white/70'>{authT('signInRequired')}</p>
            <SignInPanel clientId={clientId} compact returnTo='/submit' />
          </div>
        )}
        {updateMode && (
          <p className='rounded-xl border border-brand/25 bg-brand/10 px-3.5 py-2.5 text-xs leading-5 text-white/75'>
            {t('updateHint')}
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
            disabled={loading || !user}
            className={cn(
              'flex-center h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] text-center text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D]',
              (loading || !user) && 'cursor-not-allowed opacity-70',
            )}
          >
            {loading ? <Spinning className='size-5' /> : t('submit')}
          </button>
          <p className='text-xs leading-5 text-white/60'>
            {t('add')} <span className='text-white/70'>{WEBSITE_EXAMPLE}</span> {t('text')}
          </p>
        </div>
      </form>
    </Form>
  );
}
