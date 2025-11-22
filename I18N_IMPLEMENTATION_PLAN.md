# i18n Implementation Plan

## Overview

This document outlines the comprehensive internationalization (i18n) implementation plan for the multi-app platform. The plan considers the modular app architecture and aims to provide a flexible, scalable solution for multiple languages.

## Goals

1. **User-Centric**: Users can select their preferred language
2. **SEO-Friendly**: Support URL-based language routing
3. **Modular**: Per-app translations aligned with app architecture
4. **Scalable**: Easy to add new languages
5. **Maintainable**: Clear structure for translation management
6. **Performance**: Minimal impact on load times

## Technology Stack Analysis

### Current Setup
- **Framework**: Next.js 16.0.3 (App Router)
- **React**: 19.2.0
- **Architecture**: Multi-app platform (`/apps/chat/`, etc.)
- **Deployment**: TBD

### i18n Library Comparison

#### Option 1: next-intl ⭐ RECOMMENDED

**Pros**:
- Built specifically for Next.js App Router
- Excellent TypeScript support
- Server and client components support
- URL-based routing (`/en/...`, `/es/...`)
- Small bundle size
- Server-side rendering friendly
- Active maintenance

**Cons**:
- Next.js specific (can't use outside Next.js)
- Smaller community than react-i18next

**Best for**: Next.js App Router applications (our case)

#### Option 2: react-i18next

**Pros**:
- Large community and ecosystem
- Framework agnostic
- Rich plugin ecosystem
- Mature and battle-tested

**Cons**:
- More complex setup with Next.js App Router
- Larger bundle size
- Requires additional configuration for SSR

**Best for**: Framework-agnostic applications

#### Option 3: next-i18next

**Pros**:
- Next.js specific
- Mature solution

**Cons**:
- Built for Pages Router (not App Router)
- Moving towards deprecation
- Not recommended for new projects

**Best for**: Legacy Next.js Pages Router apps

### ✅ Decision: Use **next-intl**

**Rationale**: Best fit for Next.js 16+ App Router, excellent TypeScript support, and aligns with modern Next.js best practices.

## Architecture Design

### Directory Structure

```
/
├── locales/                        # Global translations
│   ├── en/
│   │   ├── common.json            # Shared terms (buttons, nav, etc.)
│   │   ├── auth.json              # Authentication messages
│   │   ├── errors.json            # Error messages
│   │   └── validation.json        # Validation messages
│   ├── es/
│   │   ├── common.json
│   │   ├── auth.json
│   │   ├── errors.json
│   │   └── validation.json
│   ├── fr/
│   └── de/
│
├── apps/
│   ├── chat/
│   │   ├── locales/               # Chat app translations
│   │   │   ├── en/
│   │   │   │   ├── chat.json     # Chat-specific terms
│   │   │   │   ├── models.json   # LLM model names
│   │   │   │   └── ui.json       # UI labels
│   │   │   ├── es/
│   │   │   ├── fr/
│   │   │   └── de/
│   │   └── ...
│   │
│   └── teaching/                   # Future app
│       └── locales/
│           └── en/
│               └── teaching.json
│
├── lib/
│   └── i18n/
│       ├── config.js              # i18n configuration
│       ├── request.js             # Server-side i18n
│       ├── navigation.js          # Localized navigation
│       └── provider.js            # Client provider component
│
├── middleware.js                   # Language detection & routing
│
└── app/
    └── [locale]/                  # Localized routes
        ├── layout.js
        ├── page.js
        ├── chat/
        ├── login/
        └── ...
```

### Supported Languages (Initial)

**Phase 1**: (MVP - High Priority)
1. 🇺🇸 English (en) - Default
2. 🇪🇸 Spanish (es) - Large user base
3. 🇫🇷 French (fr) - Common business language

**Phase 2**: (Expansion)
4. 🇩🇪 German (de)
5. 🇵🇹 Portuguese (pt)
6. 🇮🇹 Italian (it)

**Phase 3**: (Advanced)
7. 🇯🇵 Japanese (ja)
8. 🇨🇳 Chinese Simplified (zh-CN)
9. 🇰🇷 Korean (ko)
10. 🇦🇪 Arabic (ar) - Requires RTL support

### Translation Scope

#### 1. UI Components (Client & Server)
- Navigation menus
- Buttons and labels
- Forms and placeholders
- Modal dialogs
- Error messages
- Success notifications
- Loading states
- Empty states

#### 2. Static Content
- Landing page
- Terms of Service
- Privacy Policy
- About page
- FAQ
- Help documentation

#### 3. Authentication
- Login/Register forms
- Email templates
- Password reset flow
- Email verification
- Error messages

#### 4. Chat App
- Conversation UI
- Message input placeholders
- Model selection
- Settings panel
- Admin dashboard

#### 5. API Responses
- Error messages
- Validation errors
- Success messages

#### 6. Email Templates
- Welcome emails
- Password reset
- Email verification
- Notifications

### Language Detection Strategy

#### Priority Order:
1. **URL Parameter**: `/es/chat` (highest priority)
2. **User Profile**: Stored in `user.preferences.language`
3. **Browser Header**: `Accept-Language` header
4. **Cookie**: `NEXT_LOCALE` cookie
5. **Default**: English (`en`)

#### Implementation:
```javascript
// middleware.js
export function middleware(request) {
  // 1. Check URL locale
  const pathnameLocale = getLocaleFromPathname(request.nextUrl.pathname);

  // 2. Check user session (if authenticated)
  const userLocale = await getUserLocaleFromSession(request);

  // 3. Check browser header
  const browserLocale = request.headers.get('accept-language');

  // 4. Check cookie
  const cookieLocale = request.cookies.get('NEXT_LOCALE');

  const locale = pathnameLocale || userLocale || cookieLocale ||
                 parseBrowserLocale(browserLocale) || 'en';

  return createIntlMiddleware(locale)(request);
}
```

### User Language Selection

#### Storage Strategy:
```javascript
// In User model (models/User.js)
preferences: {
  language: {
    type: String,
    enum: ['en', 'es', 'fr', 'de', 'pt', 'it', 'ja', 'zh-CN', 'ko', 'ar'],
    default: 'en'
  },
  // ... other preferences
}
```

#### UI Component:
- Language switcher in header/navbar
- Settings page language selector
- Dropdown with flag icons
- Persists to user profile if authenticated
- Persists to cookie if anonymous

### RTL (Right-to-Left) Support

**Languages requiring RTL**: Arabic, Hebrew

**Implementation**:
```javascript
// lib/i18n/config.js
const rtlLanguages = ['ar', 'he'];

export function isRTL(locale) {
  return rtlLanguages.includes(locale);
}

// app/[locale]/layout.js
export default function Layout({ params: { locale } }) {
  const direction = isRTL(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={direction}>
      <body>
        {children}
      </body>
    </html>
  );
}
```

### Database Content Translation

#### Strategy 1: JSON Fields (Recommended for MVP)

Store translations in JSON field:
```javascript
// For chat app messages, conversation names, etc.
{
  name: {
    en: "My Conversation",
    es: "Mi Conversación",
    fr: "Ma Conversation"
  }
}
```

**Pros**: Simple, no schema changes
**Cons**: Limited querying, larger documents

#### Strategy 2: Separate Translation Collections

```javascript
// conversations collection
{
  _id: "...",
  userId: "...",
  nameKey: "conv_name_123", // Translation key
  // ...
}

// translations collection
{
  key: "conv_name_123",
  locale: "en",
  value: "My Conversation"
}
```

**Pros**: Better querying, normalized
**Cons**: More complex, additional queries

#### Strategy 3: User's Language Only (Simplest)

Only store content in user's selected language:
```javascript
{
  name: "My Conversation", // In user's language
  // ...
}
```

**Pros**: Simplest implementation
**Cons**: Can't change language for existing content

**✅ Recommendation**:
- **Phase 1**: Strategy 3 (user's language only) for user-generated content
- **Phase 2**: Evaluate Strategy 1 for critical content
- **Phase 3**: Consider Strategy 2 for advanced multi-language features

### Per-App Translation Strategy

Given our multi-app architecture:

#### Global Translations (`/locales/`)
- Common UI elements (buttons, nav, etc.)
- Authentication flows
- Error messages
- Validation messages
- Email templates

#### App-Specific Translations (`/apps/{app}/locales/`)
- App-specific terminology
- Feature descriptions
- Help text
- App settings

#### Loading Strategy:
```javascript
// Server Component
import { useTranslations } from 'next-intl';

export default function ChatPage() {
  const t = useTranslations('chat'); // From /apps/chat/locales/
  const tCommon = useTranslations('common'); // From /locales/

  return (
    <div>
      <h1>{t('title')}</h1>
      <button>{tCommon('buttons.save')}</button>
    </div>
  );
}
```

## Implementation Phases

### Phase 0: Preparation & Setup (1-2 hours)
- [ ] Install next-intl
- [ ] Create directory structure
- [ ] Configure middleware
- [ ] Set up i18n config
- [ ] Create language switcher component

**Deliverables**:
- `lib/i18n/` configuration files
- `/locales/` directory structure
- Basic middleware setup

### Phase 1: Core Infrastructure (3-4 hours)
- [ ] Implement URL-based routing (`/[locale]/`)
- [ ] Set up translation loading
- [ ] Create global translations (common, errors, validation)
- [ ] Implement language detection
- [ ] Add language switcher to UI
- [ ] Update User model with language preference

**Deliverables**:
- Working language switcher
- URL routing with locale
- Common translations in EN, ES, FR
- User language persistence

### Phase 2: Authentication Flow (2-3 hours)
- [ ] Translate login/register pages
- [ ] Translate email templates
- [ ] Translate auth error messages
- [ ] Translate validation messages
- [ ] Update auth API responses

**Deliverables**:
- Fully translated auth flow
- Localized email templates
- All auth pages in 3 languages

### Phase 3: Chat App (4-5 hours)
- [ ] Create chat app translations
- [ ] Translate chat UI components
- [ ] Translate conversation sidebar
- [ ] Translate message input
- [ ] Translate settings panel
- [ ] Translate admin dashboard

**Deliverables**:
- Chat app fully translated
- `/apps/chat/locales/` with translations
- All chat pages in 3 languages

### Phase 4: Static Pages (2-3 hours)
- [ ] Translate landing page
- [ ] Translate Terms of Service
- [ ] Translate Privacy Policy
- [ ] Translate FAQ (if exists)
- [ ] Translate help documentation

**Deliverables**:
- All static content translated
- Legal pages in multiple languages

### Phase 5: API & Error Handling (2-3 hours)
- [ ] Localize API error responses
- [ ] Localize validation errors
- [ ] Localize success messages
- [ ] Add locale parameter to API calls
- [ ] Update error handling middleware

**Deliverables**:
- API responses respect user locale
- Consistent error message formatting

### Phase 6: Testing & QA (3-4 hours)
- [ ] Test all pages in all languages
- [ ] Test language switching
- [ ] Test persistence (cookie, user profile)
- [ ] Test RTL layout (if Arabic added)
- [ ] Check for missing translations
- [ ] Verify SEO (hreflang tags)
- [ ] Performance testing

**Deliverables**:
- Test coverage for i18n
- QA checklist completed
- Bug fixes implemented

### Phase 7: Documentation & Deployment (1-2 hours)
- [ ] Document translation workflow
- [ ] Create guide for adding languages
- [ ] Document for translators
- [ ] Update ARCHITECTURE.md
- [ ] Create translation management guide

**Deliverables**:
- I18N_GUIDE.md
- Translator handbook
- Updated documentation

## Translation Management

### Workflow for Adding Translations

1. **Developer creates keys**:
   ```json
   // locales/en/common.json
   {
     "buttons": {
       "save": "Save",
       "cancel": "Cancel"
     }
   }
   ```

2. **Export to translation service** (optional):
   - Use tools like Phrase, Lokalise, or Crowdin
   - Export JSON files
   - Translators work in UI

3. **Import translations**:
   - Place in respective locale folders
   - Validate JSON structure
   - Test in application

### Translation File Organization

**Naming Convention**:
- Lowercase, kebab-case
- Grouped by feature/domain
- Keep files under 200 keys

**Example**:
```
locales/
  en/
    common.json          # <200 keys
    auth.json            # Authentication only
    errors.json          # Error messages
    validation.json      # Validation messages
    emails.json          # Email templates
```

### Missing Translation Handling

```javascript
// lib/i18n/config.js
export default {
  defaultLocale: 'en',
  locales: ['en', 'es', 'fr'],

  // Show key if translation missing (development)
  onError: (error) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Missing translation:', error);
    }
  },

  // Return key.path if missing
  getMessageFallback: ({ namespace, key }) => {
    return `${namespace}.${key}`;
  }
};
```

## SEO Considerations

### Hreflang Tags

```javascript
// app/[locale]/layout.js
export async function generateMetadata({ params: { locale } }) {
  return {
    alternates: {
      canonical: `/${locale}`,
      languages: {
        'en': '/en',
        'es': '/es',
        'fr': '/fr',
      }
    }
  };
}
```

### Sitemap Generation

Generate separate sitemaps per language:
- `/sitemap-en.xml`
- `/sitemap-es.xml`
- `/sitemap-fr.xml`

### URL Structure

**Option 1**: Subdirectory (Recommended)
- `example.com/en/chat`
- `example.com/es/chat`

**Option 2**: Subdomain
- `en.example.com/chat`
- `es.example.com/chat`

**Option 3**: Domain
- `example.com/chat` (en)
- `example.es/chat` (es)

**✅ Recommendation**: Subdirectory (easiest to manage)

## Performance Optimization

1. **Code Splitting**: Load only required translations
2. **Tree Shaking**: Remove unused translations in production
3. **Caching**: Cache translation files
4. **Lazy Loading**: Load app-specific translations on demand

```javascript
// Only load when needed
const chatTranslations = await import(`@/apps/chat/locales/${locale}/chat.json`);
```

## Accessibility

- [ ] Ensure `lang` attribute on `<html>`
- [ ] Provide language switcher with keyboard navigation
- [ ] Use ARIA labels in correct language
- [ ] Test with screen readers in multiple languages
- [ ] Ensure RTL layout is accessible

## Cost Estimation

### Time Estimates
- **Total Implementation**: 18-26 hours
- **Per Language Addition**: 8-12 hours (after initial setup)

### Phases
- Phase 0: 1-2 hours
- Phase 1: 3-4 hours
- Phase 2: 2-3 hours
- Phase 3: 4-5 hours
- Phase 4: 2-3 hours
- Phase 5: 2-3 hours
- Phase 6: 3-4 hours
- Phase 7: 1-2 hours

### External Costs (Optional)
- Professional translation: $0.10-0.30 per word
- Translation management platform: $0-500/month
- QA by native speakers: $50-100/hour

## Risks & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Missing translations | High | Fallback to English, console warnings |
| Performance impact | Medium | Code splitting, lazy loading |
| Translation quality | High | Professional translators, native QA |
| Layout breaking (RTL) | Medium | Thorough testing, use logical properties |
| SEO issues | Medium | Proper hreflang, sitemaps |
| Maintenance burden | Medium | Clear documentation, automated tools |

## Testing Strategy

### Manual Testing
- [ ] Test all pages in all languages
- [ ] Test language switcher
- [ ] Test user preference persistence
- [ ] Test anonymous user experience
- [ ] Test SEO tags
- [ ] Test email templates

### Automated Testing
```javascript
// Test translation loading
describe('i18n', () => {
  it('loads English translations', () => {
    const t = getTranslations('en', 'common');
    expect(t('buttons.save')).toBe('Save');
  });

  it('falls back to English for missing translations', () => {
    const t = getTranslations('es', 'common');
    expect(t('missing.key')).toBe('common.missing.key');
  });
});
```

### QA Checklist
- [ ] All UI text is translatable (no hardcoded strings)
- [ ] Dates formatted per locale
- [ ] Numbers formatted per locale
- [ ] Currency formatted per locale
- [ ] Time zones handled correctly
- [ ] Search works in all languages
- [ ] Forms validate in all languages

## Future Enhancements

### Phase 4+ (Long-term)
1. **Translation Management Platform**
   - Integration with Phrase/Lokalise
   - Automated translation workflows
   - Translation memory

2. **Machine Translation**
   - Google Translate API integration
   - DeepL API for higher quality
   - Auto-translate user content

3. **Pluralization**
   - Complex plural rules per language
   - ICU Message Format

4. **Date/Time Localization**
   - Relative time ("2 hours ago")
   - Calendar formats per locale
   - Time zone display

5. **Content Personalization**
   - Region-specific content
   - Locale-specific features
   - A/B testing per locale

## Success Metrics

### KPIs to Track
1. **Adoption Rate**: % users selecting non-English
2. **User Satisfaction**: Survey scores per language
3. **Engagement**: Time on site per language
4. **Conversion**: Sign-ups per language
5. **Performance**: Load time impact
6. **Coverage**: % translated strings

### Target Goals (6 months)
- 90%+ translation coverage
- <5% missing translation errors
- <100ms performance impact
- 30%+ non-English users

## Resources

### Documentation
- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Next.js i18n](https://nextjs.org/docs/app/building-your-application/routing/internationalization)
- [ICU Message Format](https://unicode-org.github.io/icu/userguide/format_parse/messages/)

### Tools
- **Translation Management**: Phrase, Lokalise, Crowdin
- **Machine Translation**: Google Translate API, DeepL
- **Testing**: i18n-ally (VS Code extension)
- **Validation**: i18next-scanner

## Approval & Next Steps

### Before Starting Implementation
- [ ] Review and approve this plan
- [ ] Decide on initial languages (EN, ES, FR confirmed?)
- [ ] Confirm timeline and resources
- [ ] Assign tasks to team members
- [ ] Set up translation workflow

### Ready to Start?
Once approved, we can begin with Phase 0: Preparation & Setup.

---

**Document Version**: 1.0
**Created**: 2025-11-22
**Status**: Planning
