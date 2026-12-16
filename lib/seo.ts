import { locales } from '../i18n';
import { BASE_URL } from './env';

const siteUrl = BASE_URL.replace(/\/$/, '');

export const SITE_NAME = 'GetAITools';

export const hreflangMap: Record<string, string> = {
  en: 'en',
  jp: 'ja',
  de: 'de',
  es: 'es',
  fr: 'fr',
  pt: 'pt',
  ru: 'ru',
  cn: 'zh-CN',
  tw: 'zh-TW',
};

const ogLocaleMap: Record<string, string> = {
  en: 'en_US',
  jp: 'ja_JP',
  de: 'de_DE',
  es: 'es_ES',
  fr: 'fr_FR',
  pt: 'pt_BR',
  ru: 'ru_RU',
  cn: 'zh_CN',
  tw: 'zh_TW',
};

export function localizedUrl(locale: string, path = '') {
  const normalizedPath = path === '' || path === '/' ? '' : `/${path.replace(/^\//, '')}`;
  const localePath = locale === 'en' ? '' : `/${locale}`;
  return `${siteUrl}${localePath}${normalizedPath}`;
}

export function getHtmlLang(locale: string) {
  return hreflangMap[locale] || locale;
}

export function getOgLocale(locale: string) {
  return ogLocaleMap[locale] || 'en_US';
}

export function getAlternateOgLocales(locale: string) {
  return locales.filter((item) => item !== locale).map((item) => ogLocaleMap[item] || item);
}

export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function languageAlternates(locale: string, path = '') {
  return {
    canonical: localizedUrl(locale, path),
    languages: Object.fromEntries([
      ...locales.map((language) => [hreflangMap[language] || language, localizedUrl(language, path)]),
      ['x-default', localizedUrl('en', path)],
    ]),
  };
}

export function socialMetadata({
  locale,
  path,
  title,
  description,
  images,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  images?: string[];
}) {
  const imageList = images?.filter(Boolean) || [];
  return {
    openGraph: {
      title,
      description,
      url: localizedUrl(locale, path),
      type: 'website' as const,
      siteName: SITE_NAME,
      locale: getOgLocale(locale),
      alternateLocale: getAlternateOgLocales(locale),
      images: imageList.length ? imageList.map((url) => ({ url, alt: title })) : undefined,
    },
    twitter: {
      card: imageList.length ? ('summary_large_image' as const) : ('summary' as const),
      title,
      description,
      images: imageList.length ? imageList : undefined,
    },
  };
}

export function organizationJsonLd() {
  return {
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/images/tap4-ai.png`,
  };
}

export function websiteJsonLd(locale: string, description: string) {
  return {
    '@type': 'WebSite',
    '@id': `${localizedUrl(locale)}/#website`,
    name: SITE_NAME,
    url: localizedUrl(locale),
    description,
    inLanguage: getHtmlLang(locale),
    publisher: { '@id': `${siteUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${localizedUrl(locale, '/query')}/{search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function faqJsonLd(entries: { question: string; answers: string[] }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: entries.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: entry.answers.join(' '),
      },
    })),
  };
}

export function itemListJsonLd(tools: { title: string; name: string }[], locale: string) {
  return {
    '@type': 'ItemList',
    numberOfItems: tools.length,
    itemListElement: tools.map((tool, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: tool.title,
      url: localizedUrl(locale, `/ai/${encodeURIComponent(tool.name)}`),
    })),
  };
}

export function jsonLdGraph(nodes: unknown[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  };
}
