// i18n Configuration
// Centralized configuration for internationalization

export const locales = ['en', 'es', 'fr'];
export const defaultLocale = 'en';

export const localeNames = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
};

export const localeFlags = {
  en: '🇺🇸',
  es: '🇪🇸',
  fr: '🇫🇷',
};

// RTL languages (for future)
export const rtlLocales = [];

export function isRTL(locale) {
  return rtlLocales.includes(locale);
}

export function isValidLocale(locale) {
  return locales.includes(locale);
}

export function getLocaleFromPathname(pathname) {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  return isValidLocale(potentialLocale) ? potentialLocale : null;
}
