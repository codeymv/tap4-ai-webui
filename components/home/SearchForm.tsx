'use client';

/* eslint-disable react/jsx-props-no-spreading */
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { trackEvent } from '@/lib/analytics/track';
import { PRIMARY_BUTTON } from '@/lib/ui-styles';
import { cn } from '@/lib/utils';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useRouter } from '@/app/navigation';

const FormSchema = z.object({
  search: z.string(),
});

export default function SearchForm({
  defaultSearch,
  size = 'md',
  className,
}: {
  defaultSearch?: string;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const t = useTranslations('Home');
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: { search: defaultSearch || '' },
  });

  const onSubmit = (data: z.infer<typeof FormSchema>) => {
    const query = data.search.trim();
    if (!query) {
      form.setError('search', { message: 'Enter a keyword' });
      return;
    }
    setSubmitting(true);
    trackEvent('search_query', { search_term_length: query.length, destination_path: '/query' });
    router.push(`/query/${encodeURIComponent(query)}`);
  };

  const isLarge = size === 'lg';

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={cn('w-full', className)}>
        <FormField
          control={form.control}
          name='search'
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div
                  className={cn(
                    'flex w-full items-center rounded-lg border border-white/[0.08] bg-white/[0.02] focus-within:border-white/25',
                    isLarge ? 'h-12 pl-4 pr-1.5 lg:h-14 lg:pl-5' : 'h-11 pl-3 pr-1.5',
                  )}
                >
                  <Search className={cn('shrink-0 text-white/50', isLarge ? 'size-5' : 'size-4')} />
                  <Input
                    {...field}
                    className={cn(
                      'h-full w-full flex-1 border-0 bg-transparent px-3 text-white placeholder:text-white/45 focus-visible:outline-none focus-visible:ring-0',
                      isLarge ? 'text-base' : 'text-sm',
                    )}
                    onChange={(event) => {
                      field.onChange(event);
                      if (form.formState.errors.search) form.clearErrors('search');
                    }}
                    placeholder={t('searchPlaceholder')}
                  />
                  <button
                    className={cn(
                      PRIMARY_BUTTON,
                      'shrink-0 border-0',
                      isLarge ? 'h-10 px-5 text-sm' : 'h-9 px-4 text-sm',
                    )}
                    disabled={submitting}
                    type='submit'
                  >
                    {submitting ? '…' : t('search')}
                  </button>
                </div>
              </FormControl>
              <FormMessage className='pl-2 pt-1 text-left text-xs text-red-300' />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
