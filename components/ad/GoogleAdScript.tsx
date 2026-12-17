import React from 'react';
import Script from 'next/script';

import { GOOGLE_ADSENSE_URL } from '@/lib/env';

// This publisher is also authorized in public/ads.txt.
const DEFAULT_ADSENSE_URL =
  'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5740628290206170';

export default function GoogleAdScript() {
  return <Script async src={GOOGLE_ADSENSE_URL || DEFAULT_ADSENSE_URL} crossOrigin='anonymous' />;
}
