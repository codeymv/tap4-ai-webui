'use client';

/* eslint-disable react/jsx-props-no-spreading */
import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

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

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      search: defaultSearch || '',
    },
  });

  const onSubmit = (data: z.infer<typeof FormSchema>) => {
    if (!data.search.trim()) return;
    router.push(`/query/${encodeURIComponent(data.search)}`);
  };

  const isLarge = size === 'lg';

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={cn('w-full', className)}>
        <FormField
          control={form.control}
          name='search'
          render={({ field }) => (
            <FormItem className='space-y-1'>
              <FormControl>
                <div
                  className={cn(
                    'group relative flex w-full items-center rounded-2xl border border-white/10 bg-white/[0.04] shadow-card backdrop-blur-xl transition-all focus-within:border-brand/60 focus-within:shadow-glow focus-within:ring-2 focus-within:ring-brand/50',
                    isLarge ? 'h-14 pl-4 pr-2 lg:h-16 lg:pl-5 lg:pr-2.5' : 'h-12 pl-3.5 pr-2',
                  )}
                >
                  <Search
                    className={cn(
                      'shrink-0 text-white/60 transition-colors group-focus-within:text-brand-light',
                      isLarge ? 'size-5 lg:size-6' : 'size-[18px]',
                    )}
                  />
                  <Input
                    placeholder={t('searchPlaceholder')}
                    {...field}
                    className={cn(
                      'h-full w-full flex-1 border-0 bg-transparent px-3 text-white placeholder:text-white/60 focus:placeholder:text-white/60 focus-visible:outline-none focus-visible:ring-0',
                      isLarge ? 'text-base lg:text-lg' : 'text-sm',
                    )}
                  />
                  <button
                    type='submit'
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B8CFF] font-semibold text-white shadow-glow transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D]',
                      isLarge ? 'h-10 px-4 text-sm lg:h-11 lg:px-6 lg:text-base' : 'h-8 px-3 text-xs',
                    )}
                  >
                    <span>{t('search')}</span>
                  </button>
                </div>
              </FormControl>
              <FormMessage className='pl-2 text-left' />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
