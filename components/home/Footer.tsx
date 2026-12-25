import { HTMLAttributeAnchorTarget } from 'react';
import { useLocale, useTranslations } from 'next-intl';

import { CONTACT_US_EMAIL } from '@/lib/env';
import { getIntentLocale, intentPages } from '@/lib/intent-pages';
import { Link } from '@/app/navigation';

import BaseImage from '../image/BaseImage';

function InfoLink({ href, title, target }: { href: string; title: string; target?: HTMLAttributeAnchorTarget }) {
  return (
    <Link
      className='text-sm text-white/55 transition-colors hover:text-white'
      href={href}
      target={target}
      title={title}
    >
      {title}
    </Link>
  );
}

const SupportLinks = [
  { href: 'https://museimg.com', title: 'Muse Image' },
  { href: 'https://gakuranroblox.com/', title: 'Gakuran Roblox Wiki' },
  { href: 'https://evomonroblox.wiki/', title: 'Evomon Roblox Wiki' },
  { href: 'https://vvultimatumwiki.com', title: 'VV Ultimatum Wiki' },
  { href: 'https://kickaluckyblock.io', title: 'Kick a Lucky Block' },
  { href: 'https://crossclimbanswer.io', title: 'Crossclimb Answer Today' },
  { href: 'https://pinpointanswer.io', title: 'Pinpoint Answer Today' },
  { href: 'https://catanboardgenerator.app/', title: 'Catan Board Generator' },
  { href: 'https://funny-coloring-pages.online/', title: 'Funny Coloring Pages' },
];

export default function Footer() {
  const t = useTranslations('Footer');
  const navT = useTranslations('Navigation');
  const intentLocale = getIntentLocale(useLocale());

  const ExploreLinks = [
    { title: navT('categories'), href: '/category' },
    { title: navT('discover'), href: '/explore' },
    { title: navT('submit'), href: '/submit' },
    { title: navT('startup'), href: '/startup' },
  ];

  return (
    <footer className='mt-auto w-full border-t border-white/[0.08] bg-[#07070D]'>
      <div className='mx-auto max-w-pc px-4 py-10 lg:px-6'>
        <div className='grid gap-8 lg:grid-cols-4'>
          <div className='flex flex-col gap-3'>
            <Link className='flex items-center gap-2' href='/'>
              <BaseImage
                alt=''
                height={28}
                src='/images/tap4-ai.svg'
                title={t('title')}
                width={28}
                className='size-7 rounded-md'
              />
              <span className='text-sm font-bold text-white'>GetAITools</span>
            </Link>
            {CONTACT_US_EMAIL && (
              <a className='w-fit text-xs text-white/55 hover:text-white' href={`mailto:${CONTACT_US_EMAIL}`}>
                {CONTACT_US_EMAIL}
              </a>
            )}
          </div>
          <div className='flex flex-col gap-2.5'>
            <p className='text-xs font-semibold text-white/60'>{t('explore')}</p>
            {ExploreLinks.map((item) => (
              <InfoLink href={item.href} key={item.href} title={item.title} />
            ))}
            {intentPages.slice(0, 3).map((intent) => (
              <InfoLink href={`/best/${intent.slug}`} key={intent.slug} title={intent.labels[intentLocale]} />
            ))}
          </div>
          <div className='flex flex-col gap-2.5'>
            <p className='text-xs font-semibold text-white/60'>{t('legal')}</p>
            <InfoLink href='/privacy-policy' title={t('privacy')} />
            <InfoLink href='/terms-of-service' title={t('termsConditions')} />
            <InfoLink href='/editorial-methodology' title={t('editorial')} />
          </div>
          <div className='flex flex-col gap-2.5'>
            <p className='text-xs font-semibold text-white/60'>{t('support')}</p>
            <div className='grid grid-cols-2 gap-x-4 gap-y-2'>
              {SupportLinks.map((item) => (
                <a
                  className='truncate text-xs text-white/55 hover:text-white'
                  href={item.href}
                  key={item.href}
                  rel='noreferrer'
                  target='_blank'
                  title={item.title}
                >
                  {item.title}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className='mt-10 border-t border-white/[0.08] pt-5 text-xs text-white/45'>
          © {new Date().getFullYear()} GetAITools
        </div>
      </div>
    </footer>
  );
}
