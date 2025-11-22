# i18n Implementation - Quick Start Guide

## 📋 Quick Reference

### Key Decisions Made

✅ **Library**: next-intl
✅ **Routing**: Subdirectory (`/en/`, `/es/`, `/fr/`)
✅ **Initial Languages**: English (en), Spanish (es), French (fr)
✅ **Architecture**: Per-app + Global translations
✅ **Database Strategy**: User's language only (Phase 1)

---

## 🚀 Implementation Checklist

### Phase 0: Setup (1-2 hours)
```bash
# Install dependencies
npm install next-intl

# Create directory structure
mkdir -p locales/{en,es,fr}
mkdir -p lib/i18n
mkdir -p apps/chat/locales/{en,es,fr}
```

**Files to create**:
- [ ] `lib/i18n/config.js` - i18n configuration
- [ ] `lib/i18n/request.js` - Server-side i18n helper
- [ ] `middleware.js` - Language detection
- [ ] `locales/en/common.json` - Global translations
- [ ] `components/LanguageSwitcher.jsx` - Language selector

### Phase 1: Core Infrastructure (3-4 hours)
- [ ] Restructure app directory to `app/[locale]/`
- [ ] Move all pages under `[locale]` folder
- [ ] Update imports and paths
- [ ] Create translation files (common, errors, validation)
- [ ] Add language switcher to navbar
- [ ] Update User model with language preference
- [ ] Test URL routing works (`/en/chat`, `/es/chat`)

### Phase 2: Authentication (2-3 hours)
- [ ] Translate login page
- [ ] Translate register page
- [ ] Translate email verification
- [ ] Translate password reset
- [ ] Create email templates in multiple languages
- [ ] Update auth API error messages

### Phase 3: Chat App (4-5 hours)
- [ ] Create `/apps/chat/locales/` structure
- [ ] Translate chat UI components
- [ ] Translate conversation sidebar
- [ ] Translate message input
- [ ] Translate settings
- [ ] Translate admin dashboard

### Phase 4: Testing (3-4 hours)
- [ ] Test all pages in EN, ES, FR
- [ ] Test language switching
- [ ] Test persistence (cookie + user profile)
- [ ] Check for missing translations
- [ ] Performance testing
- [ ] SEO validation (hreflang tags)

---

## 📁 Directory Structure

```
/
├── locales/
│   ├── en/
│   │   ├── common.json       # Buttons, navigation
│   │   ├── auth.json         # Login, register
│   │   └── errors.json       # Error messages
│   ├── es/
│   └── fr/
│
├── apps/chat/locales/
│   ├── en/chat.json
│   ├── es/chat.json
│   └── fr/chat.json
│
├── lib/i18n/
│   ├── config.js
│   └── request.js
│
├── middleware.js
│
└── app/
    └── [locale]/             # All routes under locale
        ├── layout.js
        ├── page.js
        ├── chat/
        └── login/
```

---

## 💻 Code Examples

### 1. Server Component (most common)
```javascript
import { useTranslations } from 'next-intl';

export default function MyPage() {
  const t = useTranslations('common');

  return <h1>{t('welcome')}</h1>;
}
```

### 2. Client Component
```javascript
'use client';
import { useTranslations } from 'next-intl';

export default function MyClientComponent() {
  const t = useTranslations('common');

  return <button>{t('buttons.save')}</button>;
}
```

### 3. Translation File
```json
// locales/en/common.json
{
  "welcome": "Welcome",
  "buttons": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete"
  }
}
```

### 4. Language Switcher
```javascript
'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const changeLanguage = (newLocale) => {
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.push(newPath);
  };

  return (
    <select value={locale} onChange={(e) => changeLanguage(e.target.value)}>
      <option value="en">🇺🇸 English</option>
      <option value="es">🇪🇸 Español</option>
      <option value="fr">🇫🇷 Français</option>
    </select>
  );
}
```

---

## 🗂️ Translation Keys Organization

### Common Keys (All Apps)
```
common.json
  - buttons.*           # All button labels
  - navigation.*        # Nav items
  - forms.*            # Form labels
  - actions.*          # Action verbs

errors.json
  - api.*              # API errors
  - validation.*       # Form validation
  - network.*          # Network errors

auth.json
  - login.*
  - register.*
  - verify.*
```

### App-Specific Keys (Chat)
```
chat.json
  - conversation.*     # Conversation UI
  - message.*          # Message actions
  - settings.*         # Chat settings
  - models.*           # LLM model names
```

---

## 🎯 Language Detection Priority

1. **URL locale** (`/es/chat`) ← Highest priority
2. **User profile** (`user.preferences.language`)
3. **Cookie** (`NEXT_LOCALE`)
4. **Browser header** (`Accept-Language`)
5. **Default** (`en`) ← Fallback

---

## ⏱️ Time Estimates

| Phase | Task | Time |
|-------|------|------|
| 0 | Setup & Config | 1-2h |
| 1 | Core Infrastructure | 3-4h |
| 2 | Authentication | 2-3h |
| 3 | Chat App | 4-5h |
| 4 | Static Pages | 2-3h |
| 5 | API Responses | 2-3h |
| 6 | Testing & QA | 3-4h |
| 7 | Documentation | 1-2h |
| **Total** | | **18-26h** |

---

## 🔍 Testing Checklist

- [ ] Can switch language via URL (`/en/...`, `/es/...`, `/fr/...`)
- [ ] Language persists in cookie for anonymous users
- [ ] Language persists in user profile for authenticated users
- [ ] All pages render in all 3 languages
- [ ] No missing translation warnings in console
- [ ] Forms validate in correct language
- [ ] Error messages display in correct language
- [ ] Email templates sent in user's language
- [ ] Performance: Page load time impact < 100ms
- [ ] SEO: hreflang tags present and correct
- [ ] Accessibility: `lang` attribute correct on all pages

---

## 📦 Dependencies to Install

```json
{
  "dependencies": {
    "next-intl": "^3.20.0"
  }
}
```

---

## 🚨 Common Pitfalls to Avoid

1. **Hardcoded strings**: All text must use `t('key')`
2. **Missing keys**: Use fallback for missing translations
3. **Layout breaks**: Test layout in all languages (especially long German words)
4. **Date formats**: Use `Intl.DateTimeFormat` for locale-aware dates
5. **Number formats**: Use `Intl.NumberFormat` for numbers/currency
6. **SEO**: Don't forget hreflang tags and sitemaps
7. **Performance**: Don't load all translations upfront

---

## 📝 Next Steps

1. **Review full plan**: See `I18N_IMPLEMENTATION_PLAN.md`
2. **Get approval**: Confirm languages and timeline
3. **Start Phase 0**: Install next-intl and create structure
4. **Follow phases**: Work through phases 1-7 sequentially

---

## 🤔 Questions to Answer Before Starting

- [ ] Which languages do we support in Phase 1? (EN, ES, FR confirmed?)
- [ ] Do we need RTL support immediately? (Arabic, Hebrew)
- [ ] Who will provide translations? (Professional translator vs machine translation)
- [ ] What's the translation workflow? (Manual files vs translation platform)
- [ ] Do we need to support changing language for existing content?
- [ ] What's the budget for professional translation?

---

## 🆘 Help & Resources

- **Full Plan**: `I18N_IMPLEMENTATION_PLAN.md`
- **next-intl Docs**: https://next-intl-docs.vercel.app/
- **Next.js i18n**: https://nextjs.org/docs/app/building-your-application/routing/internationalization

---

**Status**: Ready to implement
**Estimated Time**: 18-26 hours
**Confidence**: High (next-intl is well-documented and battle-tested)
