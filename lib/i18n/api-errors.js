// lib/i18n/api-errors.js
// Helper for locale-aware API error responses

import { getRequestConfig } from 'next-intl/server';

/**
 * Get localized error message
 * @param {string} key - Translation key (e.g., 'auth.invalid_credentials')
 * @param {string} locale - Locale code (en, es, fr)
 * @param {Object} params - Optional parameters for interpolation
 * @returns {string} Localized error message
 */
export async function getErrorMessage(key, locale = 'en', params = {}) {
  try {
    const config = await getRequestConfig({ requestLocale: Promise.resolve(locale) });
    const messages = config.messages;

    // Navigate through nested keys (e.g., 'auth.invalid_credentials')
    const keys = key.split('.');
    let message = messages;

    for (const k of keys) {
      if (message && typeof message === 'object') {
        message = message[k];
      } else {
        // Key not found, return fallback
        return key;
      }
    }

    // Interpolate parameters if any
    if (typeof message === 'string' && Object.keys(params).length > 0) {
      return message.replace(/\{(\w+)\}/g, (match, paramKey) => {
        return params[paramKey] !== undefined ? params[paramKey] : match;
      });
    }

    return message || key;
  } catch (error) {
    console.error('Error getting localized message:', error);
    return key; // Fallback to key if translation fails
  }
}

/**
 * Get locale from request headers
 * @param {Request} request - Next.js request object
 * @returns {string} Locale code
 */
export function getLocaleFromRequest(request) {
  // Try to get locale from Accept-Language header
  const acceptLanguage = request.headers.get('accept-language');
  if (acceptLanguage) {
    const primaryLang = acceptLanguage.split(',')[0].split('-')[0].toLowerCase();
    if (['en', 'es', 'fr'].includes(primaryLang)) {
      return primaryLang;
    }
  }

  // Try to get from custom X-Locale header
  const customLocale = request.headers.get('x-locale');
  if (customLocale && ['en', 'es', 'fr'].includes(customLocale)) {
    return customLocale;
  }

  // Default to English
  return 'en';
}

/**
 * Create error response with localized message
 * @param {string} key - Translation key
 * @param {number} status - HTTP status code
 * @param {Request} request - Next.js request object
 * @param {Object} params - Optional parameters
 * @returns {Promise<Response>} NextResponse with localized error
 */
export async function createErrorResponse(key, status, request, params = {}) {
  const locale = getLocaleFromRequest(request);
  const message = await getErrorMessage(key, locale, params);

  const { NextResponse } = await import('next/server');
  return NextResponse.json({ error: message }, { status });
}
