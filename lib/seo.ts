import { BASE_URL } from './env';
import toolPath from './tool-path';

const siteUrl = BASE_URL.replace(/\/$/, '');

export const SITE_NAME = 'GetAITools';

export function siteUrlFor(path = '') {
  return path && path !== '/' ? `${siteUrl}/${path.replace(/^\//, '')}` : siteUrl;
}

export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function socialMetadata({
  path,
  title,
  description,
  images,
}: {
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
      url: siteUrlFor(path),
      type: 'website' as const,
      siteName: SITE_NAME,
      locale: 'en_US',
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

export function websiteJsonLd(description: string) {
  return {
    '@type': 'WebSite',
    '@id': `${siteUrlFor()}/#website`,
    name: SITE_NAME,
    url: siteUrlFor(),
    description,
    inLanguage: 'en',
    publisher: { '@id': `${siteUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrlFor('/query')}/{search_term_string}`,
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

export function itemListJsonLd(tools: { title: string; name: string }[]) {
  return {
    '@type': 'ItemList',
    numberOfItems: tools.length,
    itemListElement: tools.map((tool, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: tool.title,
      url: siteUrlFor(toolPath(tool.name)),
    })),
  };
}

export function jsonLdGraph(nodes: unknown[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  };
}
