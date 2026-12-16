'use client';

import { useEffect, useState } from 'react';
import { languages } from '@/i18n';
import { useLocale } from 'next-intl';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { usePathname, useRouter } from '../app/navigation';
import Icon from './image/Icon';

export default function LocaleSwitcher() {
  const currentLocale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [localeVal, setLocaleVal] = useState(currentLocale);

  useEffect(() => {
    setLocaleVal(currentLocale);
  }, [currentLocale]);

  const onValueChange = (newLocale: string) => {
    if (newLocale === currentLocale) return;
    setLocaleVal(newLocale);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.replace(`${pathname}${search}${hash}`, { locale: newLocale });
  };

  return (
    <Select value={localeVal} onValueChange={onValueChange}>
      <SelectTrigger className='flex h-9 w-auto min-w-[74px] items-center gap-1.5 rounded-full border-white/10 bg-white/5 px-3 text-xs font-medium text-white/70 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070D] [&>span]:flex [&>span]:items-center [&>span]:gap-1'>
        <Icon src='/icons/global.svg' className='size-3.5 opacity-70' />
        <SelectValue placeholder='locale'>{localeVal.toUpperCase()}</SelectValue>
      </SelectTrigger>
      <SelectContent className='border-white/10 bg-[#11121C] text-white'>
        {languages.map((language) => (
          <SelectItem
            value={language.lang}
            key={language.code}
            className='cursor-pointer text-white/80 focus:bg-white/10 focus:text-white'
          >
            {language.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
