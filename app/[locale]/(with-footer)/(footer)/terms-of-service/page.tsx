import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { languageAlternates, socialMetadata } from '@/lib/seo';
import { Link } from '@/app/navigation';

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'Metadata.terms' });
  const title = t('title');
  const description = t('description');
  const path = '/terms-of-service';
  return {
    title,
    description,
    alternates: languageAlternates(locale, path),
    ...socialMetadata({ locale, path, title, description }),
  };
}

export default function Page() {
  const t = useTranslations('FooterNavigation.termsConditions');

  return (
    <div className='prose mx-auto p-6 text-gray-200 prose-headings:text-gray-200'>
      <h1>{t('1-h1')}</h1>
      <p>{t('1-p')}</p>

      <h2>{t('2-h2')}</h2>
      <ul>
        <li>{t('2-p')}</li>
      </ul>

      <h2>{t('3-h2')}</h2>
      <ul>
        <li>{t('3-p')}</li>
      </ul>

      <h2>{t('4-h2')}</h2>
      <ul>
        <li>
          {t('4-p')}{' '}
          <Link href='/terms-of-service' className='font-bold text-white hover:text-white'>
            {t('terms-of-service')}
          </Link>
        </li>
      </ul>

      <h2>{t('5-h2')}</h2>
      <ul>
        <li>{t('5-p')}</li>
      </ul>

      <h2>{t('6-h2')}</h2>
      <ul>
        <li>{t('6-p')}</li>
      </ul>

      <h2>{t('7-h2')}</h2>
      <ul>
        <li>{t('7-p')}</li>
      </ul>

      <p>{t('last-p')}</p>
    </div>
  );
}
