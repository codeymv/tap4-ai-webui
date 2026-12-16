'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTop() {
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
          className='fixed bottom-8 right-8 hidden items-center justify-center rounded-full border border-white/10 bg-white/10 p-3 text-white/70 shadow-card backdrop-blur-xl transition-colors hover:border-brand/50 hover:bg-brand/25 hover:text-white lg:flex'
        >
          <ArrowUp className='size-4' />
          <span className='sr-only'>Go to Top</span>
        </button>
      )}
    </div>
  );
}
