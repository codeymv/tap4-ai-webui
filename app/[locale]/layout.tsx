import { Metadata } from 'next';
import { NextIntlClientProvider, useMessages } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { Toaster } from '@/components/ui/sonner';
import Navigation from '@/components/home/Navigation';

import './globals.css';

import { BASE_URL } from '@/lib/env';
import { SITE_NAME } from '@/lib/seo';
import GoogleAdScript from '@/components/ad/GoogleAdScript';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';
import ClarityScript from '@/components/analytics/ClarityScript';
import SeoScript from '@/components/seo/SeoScript';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.home' });

  return {
    metadataBase: new URL(BASE_URL),
    title: {
      default: t('title'),
      template: `%s | ${SITE_NAME}`,
    },
    description: t('description'),
    applicationName: SITE_NAME,
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
    },
  };
}

export default function RootLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const messages = useMessages();

  return (
    <html lang='en' suppressHydrationWarning className='dark'>
      <head>
        <GoogleAdScript />
        <ClarityScript />
      </head>
      <body className='relative mx-auto flex min-h-screen w-full flex-col bg-tap4-black font-sans text-white antialiased'>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Toaster
            offset={24}
            position='bottom-center'
            toastOptions={{
              classNames: {
                error: 'bg-red-400',
                success: 'text-green-400',
                warning: 'text-yellow-400',
                info: 'bg-blue-400',
              },
            }}
          />
          <Navigation />
          {children}
        </NextIntlClientProvider>
        <SeoScript />
        <AnalyticsTracker />
      </body>
    </html>
  );
}
