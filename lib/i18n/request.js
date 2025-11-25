// Server-side i18n configuration
// Used to get messages for server components
import { getRequestConfig } from 'next-intl/server';
import { locales, defaultLocale } from './config';

export default getRequestConfig(async ({ requestLocale }) => {
  // This runs on the server for every request
  let locale = await requestLocale;

  // Validate that the incoming `locale` parameter is valid
  if (!locale || !locales.includes(locale)) {
    locale = defaultLocale;
  }

  return {
    locale,
    messages: {
      // Global translations
      common: (await import(`../../locales/${locale}/common.json`)).default,
      auth: (await import(`../../locales/${locale}/auth.json`)).default,
      errors: (await import(`../../locales/${locale}/errors.json`)).default,
      validation: (await import(`../../locales/${locale}/validation.json`)).default,
      home: (await import(`../../locales/${locale}/home.json`)).default,
      dashboard: (await import(`../../locales/${locale}/dashboard.json`)).default,

      // Chat app translations
      chat: (await import(`../../apps/chat/locales/${locale}/chat.json`)).default,
    },
  };
});
