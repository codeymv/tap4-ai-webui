import { getMiddlewareMatchers } from 'next/dist/build/analysis/get-page-static-info';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import middleware, { config } from './middleware';

function visit(path: string, method = 'GET') {
  return middleware(
    new NextRequest(`https://getaitools.app${path}`, {
      method,
      headers: { cookie: 'NEXT_LOCALE=cn', 'accept-language': 'ja' },
    }),
  );
}

describe('English routing', () => {
  it.each(['en', 'jp', 'de', 'es', 'fr', 'pt', 'ru', 'cn', 'tw'])('retires /%s in one hop', (prefix) => {
    const path = '/ai/a.b%20c%23d?tag=a%2Fb&tag=c';
    const response = visit(`/${prefix}${path}`);
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(`https://getaitools.app${path}`);
    expect(visit(`/${prefix}/`, 'HEAD').headers.get('location')).toBe('https://getaitools.app/');
  });

  it.each(['/', '/explore/page/2?view=list', '/ai/a.b', '/sign-in', '/dashboard', '/account', '/english'])(
    'only rewrites %s internally',
    (path) => {
      const response = visit(path);
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('link')).toBeNull();
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(response.headers.get('x-middleware-rewrite')).toBe(`https://getaitools.app/en${path === '/' ? '' : path}`);
    },
  );

  it.each(['/cn/api/submit', '/fr/admin', '/cn//other.test', '/jp/de/submit', '/cn/unknown'])(
    'does not redirect %s',
    (path) => {
      expect(visit(path).status).toBe(404);
    },
  );

  it.each([
    ['/en/sign-in', '/sign-in'],
    ['/tw/account', '/account'],
    ['/jp/dashboard', '/dashboard'],
    ['/en/query/tool.io/page/2', '/query/tool.io/page/2'],
  ])('retires %s in one hop', (path, target) => {
    const response = visit(path);
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(`https://getaitools.app${target}`);
  });

  it('does not redirect writes', () => {
    expect(visit('/es/submit', 'POST').headers.has('location')).toBe(false);
    expect(visit('/sign-in', 'POST').headers.get('x-middleware-rewrite')).toBe('https://getaitools.app/en/sign-in');
  });
});

it('matches dotted public paths after Next compiles the matcher and skips non-page requests', () => {
  const matchers = getMiddlewareMatchers(config.matcher, {});
  const matches = (path: string) => matchers.some(({ regexp }) => new RegExp(regexp).test(path));
  [
    '/ai/example.com',
    '/jp/ai/example.com',
    '/cn/query/tool.io',
    '/cn/query/tool.io/page/2',
    '/fr/',
    '/sign-in',
    '/dashboard',
    '/account',
  ].forEach((path) => {
    expect(matches(path)).toBe(true);
  });
  ['/api/submit', '/_next/static/app.js', '/sitemap.xml', '/robots.txt', '/images/logo.svg'].forEach((path) => {
    expect(matches(path)).toBe(false);
  });
});

it.each([
  ['/ai/example.com/', '/ai/example.com'],
  ['/jp/ai/example.com/', '/ai/example.com'],
  ['/cn/query/tool.io/', '/query/tool.io'],
  ['/jp/query/Overview/page/2/', '/query/Overview/page/2'],
  ['/cn/', '/'],
])('redirects %s directly to its final URL with the original query', (path, target) => {
  const matchers = getMiddlewareMatchers(config.matcher, {});
  expect(matchers.some(({ regexp }) => new RegExp(regexp).test(path))).toBe(true);
  const search = '?view=list&ref=a%2Fb&ref=c';
  const response = visit(path + search);
  expect(response.status).toBe(308);
  expect(response.headers.get('location')).toBe(`https://getaitools.app${target}${search}`);
  expect(visit(target + search).headers.has('location')).toBe(false);
});
