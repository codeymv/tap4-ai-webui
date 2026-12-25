import { HTMLAttributeAnchorTarget } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { CONTACT_US_EMAIL } from '@/lib/env';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import { Link } from '@/app/navigation';

import BaseImage from '../image/BaseImage';

function InfoLink({
  href,
  title,
  target,
  type,
}: {
  href: string;
  title: string;
  target?: HTMLAttributeAnchorTarget;
  type?: string;
}) {
  return (
    <Link
      href={href}
      title={title}
      className='whitespace-nowrap text-sm text-white/60 transition-colors hover:text-white'
      target={target}
      type={type}
    >
      {title}
    </Link>
  );
}

export default function Footer() {
  const t = useTranslations('Footer');
  const navT = useTranslations('Navigation');
  const intentLocale = getIntentLocale(useLocale());
  const year = new Date().getFullYear();

  const SupportLinks = [
    {
      title: 'Muse Image',
      href: 'https://museimg.com',
    },
    {
      title: 'Gakuran Roblox Wiki',
      href: 'https://gakuranroblox.com/',
    },
    {
      title: 'Evomon Roblox Wiki',
      href: 'https://evomonroblox.wiki/',
    },
    {
      title: 'VV Ultimatum Wiki',
      href: 'https://vvultimatumwiki.com',
    },
    {
      title: 'Kick a Lucky Block',
      href: 'https://kickaluckyblock.io',
    },
    {
      title: 'Happy Horse AI',
      href: 'https://happyaihorse.com',
    },
    {
      title: 'Crossclimb Answer Today',
      href: 'https://crossclimbanswer.io',
    },
    {
      title: 'Pinpoint Answer Today',
      href: 'https://pinpointanswer.io',
    },
    {
      title: 'Catan Board Generator',
      href: 'https://catanboardgenerator.app/',
    },
    {
      title: 'Funny Coloring Pages',
      href: 'https://funny-coloring-pages.online/',
    },
    {
      title: 'NPE4J',
      href: 'https://npe4j.com/',
    },
    {
      title: t('tap4'),
      href: 'https://getaitools.app/',
    },
  ];

  const ExploreLinks = [
    { title: navT('categories'), href: '/category' },
    { title: navT('discover'), href: '/explore' },
    { title: navT('submit'), href: '/submit' },
    { title: navT('startup'), href: '/startup' },
    { title: t('editorial'), href: '/editorial-methodology' },
  ];

  const popularGuides = intentPages.slice(0, 6);

  const INFO_LIST = [
    {
      title: t('privacy'),
      href: '/privacy-policy',
    },
    {
      title: t('termsConditions'),
      href: '/terms-of-service',
    },
  ];

  return (
    <footer className='mt-auto w-full border-t border-white/[0.06] bg-[#06060B]'>
      <div className='mx-auto max-w-pc px-4 py-12 lg:px-6 lg:py-16'>
        <div className='grid gap-10 lg:grid-cols-[1.15fr_0.7fr_0.7fr_1.5fr]'>
          <div className='flex flex-col gap-4'>
            <Link href='/' className='flex items-center gap-2.5'>
              <BaseImage
                src='/images/tap4-ai.svg'
                alt=''
                title={t('title')}
                width={34}
                height={34}
                className='size-[34px] rounded-xl'
              />
              <span className='text-base font-bold tracking-tight text-white'>GetAITools</span>
            </Link>
            <p className='max-w-xs text-sm leading-6 text-white/60'>{t('subTitle')}</p>
            {CONTACT_US_EMAIL && (
              <a
                href={`mailto:${CONTACT_US_EMAIL}`}
                className='inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white/60 transition-colors hover:border-brand/40 hover:text-white'
              >
                <Mail className='size-3.5' aria-hidden='true' />
                {CONTACT_US_EMAIL}
              </a>
            )}
          </div>
          <div className='flex flex-col gap-3'>
            <p className='text-xs font-semibold uppercase tracking-[0.16em] text-white/60'>{t('explore')}</p>
            <div className='flex flex-col gap-2.5'>
              {ExploreLinks.map((item) => (
                <InfoLink key={item.href} href={item.href} title={item.title} />
              ))}
            </div>
            <p className='mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/60'>{t('bestGuides')}</p>
            <div className='flex flex-col gap-2.5'>
              {popularGuides.map((intent) => (
                <InfoLink key={intent.slug} href={`/best/${intent.slug}`} title={intent.labels[intentLocale]} />
              ))}
            </div>
          </div>
          <div className='flex flex-col gap-3'>
            <p className='text-xs font-semibold uppercase tracking-[0.16em] text-white/60'>{t('legal')}</p>
            <div className='flex flex-col gap-2.5'>
              {INFO_LIST.map((item) => (
                <InfoLink key={item.href} href={item.href} title={item.title} />
              ))}
            </div>
          </div>
          <div className='flex flex-col gap-3'>
            <p className='text-xs font-semibold uppercase tracking-[0.16em] text-white/60'>{t('support')}</p>
            <div className='grid grid-cols-2 gap-x-4 gap-y-2.5'>
              {SupportLinks.map((item) => (
                <a
                  href={item.href}
                  key={item.href}
                  target='_blank'
                  rel='noreferrer'
                  className='inline-flex items-center gap-1 text-xs text-white/60 transition-colors hover:text-white sm:text-sm'
                  title={item.title}
                >
                  <span className='truncate'>{item.title}</span>
                  <ArrowUpRight className='size-3 shrink-0 opacity-60' aria-hidden='true' />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className='mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-white/60 sm:flex-row'>
          <p>
            © {year} GetAITools. {t('rights')}
          </p>
          <p className='text-center sm:text-right'>{t('title')}</p>
        </div>
      </div>
    </footer>
  );
}
