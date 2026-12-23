const env = process.env as Record<string, string>;

export const BASE_URL =
  env.NEXT_PUBLIC_SITE_URL || (env.VERCEL_URL ? `https://${env.VERCEL_URL}` : 'https://getaitools.app');

export const { GOOGLE_TRACKING_ID, GOOGLE_ADSENSE_URL, CONTACT_US_EMAIL, CLARITY_PROJECT_ID } = env;
