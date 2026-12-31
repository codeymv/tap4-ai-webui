'use client';

import { useEffect, useRef } from 'react';

import { attachAnalyticsListeners, trackSoftPageView } from '@/lib/analytics/listeners';
import { usePathname } from '@/app/navigation';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => attachAnalyticsListeners(), []);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    trackSoftPageView(pathname);
  }, [pathname]);

  return null;
}
