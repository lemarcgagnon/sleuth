// lib/client/language.js
// Client-side language preference management

/**
 * Get user's stored language preference
 * @returns {string|null} Language code or null
 */
export function getStoredLanguage() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('userLanguage');
}

/**
 * Store user's language preference
 * @param {string} language - Language code (en, es, fr)
 */
export function storeLanguage(language) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('userLanguage', language);
}

/**
 * Clear stored language preference
 */
export function clearLanguage() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('userLanguage');
}

/**
 * Get browser's default language
 * @returns {string} Language code (defaults to 'en')
 */
export function getBrowserLanguage() {
  if (typeof window === 'undefined') return 'en';

  const browserLang = navigator.language || navigator.userLanguage;
  const primaryLang = browserLang.split('-')[0].toLowerCase();

  // Return if supported, otherwise default to English
  return ['en', 'es', 'fr'].includes(primaryLang) ? primaryLang : 'en';
}

/**
 * Get user's preferred language with fallback priority:
 * 1. Stored preference
 * 2. Browser language
 * 3. Default (en)
 * @returns {string} Language code
 */
export function getPreferredLanguage() {
  return getStoredLanguage() || getBrowserLanguage() || 'en';
}

/**
 * Sync language preference with backend
 * @param {string} language - Language code
 * @returns {Promise<boolean>} Success status
 */
export async function syncLanguageWithBackend(language) {
  try {
    const response = await fetch('/api/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ preferences: { language } }),
    });

    return response.ok;
  } catch (error) {
    console.error('Failed to sync language with backend:', error);
    return false;
  }
}

/**
 * Change user's language preference
 * @param {string} language - Language code (en, es, fr)
 * @param {boolean} syncBackend - Whether to sync with backend (default: true)
 * @returns {Promise<boolean>} Success status
 */
export async function changeLanguage(language, syncBackend = true) {
  // Validate language
  if (!['en', 'es', 'fr'].includes(language)) {
    console.error('Invalid language:', language);
    return false;
  }

  // Store locally
  storeLanguage(language);

  // Sync with backend if authenticated and syncBackend is true
  if (syncBackend && typeof window !== 'undefined' && localStorage.getItem('token')) {
    await syncLanguageWithBackend(language);
  }

  // Reload page to apply new language
  if (typeof window !== 'undefined') {
    const currentPath = window.location.pathname;
    const pathParts = currentPath.split('/');

    // If URL has locale prefix, replace it
    if (pathParts[1] && ['en', 'es', 'fr'].includes(pathParts[1])) {
      pathParts[1] = language;
      window.location.pathname = pathParts.join('/');
    } else {
      // Add locale prefix
      window.location.pathname = `/${language}${currentPath}`;
    }
  }

  return true;
}
