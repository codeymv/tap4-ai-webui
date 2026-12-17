import createMiddleware from 'next-intl/middleware';

// Keep [locale] as an internal route only. Old cookies must not change public URLs.
const intlMiddleware = createMiddleware({
  locales: ['en'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeDetection: false,
  alternateLinks: false,
});

export default intlMiddleware;
