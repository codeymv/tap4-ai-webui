'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ScrollToTop() {
  const t = useTranslations('Common');
  const [isVisible, setIsVisible] = useState(false);

  const toggleVisibility = () => {
    if (window.pageYOffset > 300) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  };

  useEffect(() => {
    window.addEventListener('scroll', toggleVisibility);

    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <div>
      {isVisible && (
        <button
          type='button'
          onClick={scrollToTop}
          className='fixed bottom-8 right-8 hidden items-center justify-center rounded-full border border-white/10 bg-white/10 p-3 text-white/70 shadow-card backdrop-blur-xl transition-colors hover:border-brand/50 hover:bg-brand/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 lg:flex'
        >
          <ArrowUp className='size-4' />
          <span className='sr-only'>{t('backToTop')}</span>
        </button>
      )}
    </div>
  );
}
