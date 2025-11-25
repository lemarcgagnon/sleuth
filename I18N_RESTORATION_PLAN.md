# 🌍 i18n Restoration Plan - Complete Coverage

**Date**: November 24, 2025
**Current Status**: 75-80% Complete
**Target**: 100% Complete
**Estimated Effort**: 20-25 hours

---

## 📊 Executive Summary

### Findings from Investigation

The i18n infrastructure is **well-implemented** using next-intl, but **execution is incomplete**. While core user-facing features (authentication, chat, home page, main dashboard) are properly internationalized, significant gaps exist in:

1. **Admin Pages**: 4 pages completely missing i18n implementation
2. **Admin Components**: 1 critical component (CompanyForm) has zero i18n
3. **API Routes**: Zero API routes using the i18n error helper (all errors English-only)
4. **Navigation**: Multiple locale-aware routing issues

### Coverage Analysis

| Category | Complete | Partial | Not Started | Total |
|----------|----------|---------|-------------|-------|
| **Auth Pages** | 2 | 0 | 0 | 2 |
| **Dashboard Pages** | 4 | 2 | 4 | 10 |
| **Admin Components** | 2 | 0 | 1 | 3 |
| **Common Components** | 2 | 0 | 0 | 2 |
| **API Routes** | 0 | 0 | ~50+ | ~50+ |

---

## 🎯 Critical Gaps Identified

### Priority 1: CRITICAL (Must Fix Immediately)

#### 1.1 Navigation Issues (2-3 hours)
**Impact**: Users redirected to wrong locale when not authenticated

**Files Affected**:
- `app/[locale]/(admin)/dashboard/departments/page.js` (lines 49, 54)
- `app/[locale]/(admin)/dashboard/departments/[id]/page.js` (lines 53, 58)
- `app/[locale]/(admin)/dashboard/users/[id]/page.js` (lines 46, 51, 227, 242)

**Fix Required**:
```javascript
// BEFORE (Wrong):
router.push("/login");
router.push("/chat");
router.push("/dashboard/users");

// AFTER (Correct):
router.push(`/${locale}/login`);
router.push(`/${locale}/chat`);
router.push(`/${locale}/dashboard/users`);
```

**Steps**:
1. Add `useLocale()` import to each file
2. Update all `router.push()` calls to include `/${locale}/` prefix
3. Test redirection in all locales

---

#### 1.2 Departments Page - Complete Missing i18n (3-4 hours)
**File**: `app/[locale]/(admin)/dashboard/departments/page.js` (554 lines)
**Status**: Zero i18n implementation

**Issues**:
- ❌ No `useTranslations` or `useLocale` imports
- ❌ Navigation redirects missing locale (see 1.1)
- ❌ Extensive hardcoded English strings throughout

**Hardcoded Strings to Replace** (Sample):
- Line 277: `title="Departments"`
- Line 280: `actionLabel="Create Department"`
- Line 362: `"Members:"`
- Line 368: `"Manager:"`
- Line 414: `"Status:"`
- Line 427: `"Edit Department" / "Create Department"`
- Line 459: `"Department Manager"`

**Translation Keys Needed** (Already exist in `dashboard.json`):
```json
{
  "departments": {
    "title": "Departments",
    "subtitle": "Manage departments and their members",
    "add_department": "Create Department",
    "edit_department": "Edit Department",
    "delete_department": "Delete Department",
    "members": "Members:",
    "manager": "Manager:",
    "status": "Status:",
    "department_manager": "Department Manager",
    "form": {
      "name_label": "Department Name",
      "description_label": "Description",
      "manager_label": "Manager",
      "budget_label": "Budget",
      "save": "Save Department",
      "cancel": "Cancel"
    }
  }
}
```

**Implementation Pattern**:
```javascript
"use client";

import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";

export default function DepartmentsPage() {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();

  // Fix navigation
  router.push(`/${locale}/login`);

  // Replace hardcoded strings
  <PageHeader
    title={t("departments.title")}
    subtitle={t("departments.subtitle")}
    actionLabel={t("departments.add_department")}
  />

  // ... etc
}
```

**Steps**:
1. Add i18n imports at top of file
2. Initialize hooks: `const t = useTranslations("dashboard");` and `const locale = useLocale();`
3. Find all hardcoded strings using grep: `grep -n '"[A-Z]' departments/page.js`
4. Replace each string with appropriate translation key
5. Fix navigation calls (see 1.1)
6. Test in all 3 locales (EN, ES, FR)

---

#### 1.3 CompanyForm Component - Zero i18n (2-3 hours)
**File**: `components/admin/CompanyForm.jsx` (330 lines)
**Status**: Completely in English, zero i18n

**Impact**: Critical component used throughout admin interface

**Hardcoded Strings Found**:
- Line 48: `"Company name is required"`
- Line 49: `"Billing email is required"`
- Line 50: `"Invalid email format"`
- Line 52: `"Must have at least 1 user"`
- Line 53: `"Must have at least 1 department"`
- Line 69: `"Basic Information"`
- Line 72: `"Company Name *"`
- Line 83: `"Plan"`
- Lines 90-101: Plan dropdown options ("Free Plan", "Basic Plan", "Premium Plan", "Enterprise Plan")
- Lines 106-117: Status dropdown options ("Active", "Inactive", "Suspended")
- Line 123: `"Limits & Quotas"`
- Line 127: `"Max Users"`
- Line 144: `"Max Departments"`
- Line 157: `"Billing Details"`
- Line 161: `"Billing Email *"`
- Line 173: `"Subscription Status"`
- Lines 178-189: Subscription status options ("Active", "Suspended", "Cancelled", "Past Due")
- Lines 200-218: Button labels ("Cancel", "Close", "Update Company", "Create Company")

**Translation Keys Needed** (to add to `dashboard.json`):
```json
{
  "companies": {
    "title": "Companies",
    "subtitle": "Manage all companies in the system",
    "add_company": "Add Company",
    "edit_company": "Edit Company",
    "delete_company": "Delete Company",
    "form": {
      "basic_info": "Basic Information",
      "name_label": "Company Name *",
      "name_required": "Company name is required",
      "plan_label": "Plan",
      "plan_free": "Free Plan",
      "plan_basic": "Basic Plan",
      "plan_premium": "Premium Plan",
      "plan_enterprise": "Enterprise Plan",
      "status_label": "Status",
      "status_active": "Active",
      "status_inactive": "Inactive",
      "status_suspended": "Suspended",
      "limits_quotas": "Limits & Quotas",
      "max_users_label": "Max Users",
      "max_users_error": "Must have at least 1 user",
      "max_departments_label": "Max Departments",
      "max_departments_error": "Must have at least 1 department",
      "billing_details": "Billing Details",
      "billing_email_label": "Billing Email *",
      "billing_email_required": "Billing email is required",
      "billing_email_invalid": "Invalid email format",
      "subscription_status_label": "Subscription Status",
      "subscription_active": "Active",
      "subscription_suspended": "Suspended",
      "subscription_cancelled": "Cancelled",
      "subscription_past_due": "Past Due",
      "save": "Save",
      "cancel": "Cancel",
      "close": "Close",
      "update_company": "Update Company",
      "create_company": "Create Company"
    }
  }
}
```

**Implementation Steps**:
1. Add i18n import: `import { useTranslations } from "next-intl";`
2. Add hook: `const t = useTranslations("dashboard");`
3. Replace validation error strings in `validate()` function
4. Replace section titles
5. Replace form labels
6. Replace dropdown options
7. Replace button labels
8. Add translation keys to `locales/en/dashboard.json`
9. Copy keys to ES and FR files
10. Test form in all locales

---

#### 1.4 Department Detail Page - Missing i18n (2-3 hours)
**File**: `app/[locale]/(admin)/dashboard/departments/[id]/page.js`
**Status**: No i18n implementation

**Issues**:
- ❌ No i18n hooks
- ❌ Navigation issues (lines 53, 58)
- ❌ Hardcoded strings for member management

**Steps**: Same pattern as Departments page (1.2)

---

#### 1.5 User Detail Page - Missing i18n (2-3 hours)
**File**: `app/[locale]/(admin)/dashboard/users/[id]/page.js`
**Status**: No i18n implementation

**Issues**:
- ❌ No i18n hooks
- ❌ Multiple navigation issues (lines 46, 51, 227, 242)
- ❌ Hardcoded strings for user details, activity log

**Steps**: Same pattern as Departments page (1.2)

---

### Priority 2: HIGH (Complete for Full Coverage)

#### 2.1 Companies Page - Partial i18n (1-2 hours)
**File**: `app/[locale]/(admin)/dashboard/companies/page.js`
**Status**: Has i18n hooks, needs string replacement

**Issues**:
- ✅ Has `useTranslations('dashboard')` hook
- ❌ Still has some hardcoded strings

**Steps**:
1. Find remaining hardcoded strings with grep
2. Replace with translation keys
3. Verify translation keys exist in dashboard.json (some may need to be added)
4. Test in all locales

---

#### 2.2 Conversations Page - Partial i18n (1-2 hours)
**File**: `app/[locale]/(admin)/dashboard/conversations/page.js`
**Status**: Has i18n hooks, needs string replacement

**Issues**: Same as Companies page

**Translation Keys** (Already exist in dashboard.json):
```json
{
  "conversations": {
    "title": "Conversations",
    "subtitle": "View all user conversations",
    "view_messages": "View Messages",
    "delete_conversation": "Delete Conversation",
    "table": {
      "user": "User",
      "title": "Title",
      "messages": "Messages",
      "last_message": "Last Message",
      "created": "Created",
      "actions": "Actions"
    }
  }
}
```

---

#### 2.3 Users Page - Partial i18n (1-2 hours)
**File**: `app/[locale]/(admin)/dashboard/users/page.js`
**Status**: Has i18n hooks, needs completion

**Translation Keys** (Already exist in dashboard.json):
- Complete user management section exists (lines 115-308)
- Includes: form, table, filters, actions, badges

**Steps**:
1. Verify all strings use translation keys
2. Check filter dropdowns
3. Check modal content
4. Test thoroughly

---

### Priority 3: API Error Localization (8-10 hours)

#### 3.1 Status: NOT IMPLEMENTED
**Finding**: ZERO API routes use the i18n error helper

**Impact**: All API errors returned in English regardless of user's language preference

**Evidence**:
- Searched for `createErrorResponse`, `getErrorMessage`, `getLocaleFromRequest`
- Result: No files found in `/app/api/**/*.js`

**Example Non-Localized Routes**:
1. `app/api/admin/companies/route.js`
2. `app/api/admin/companies/[id]/route.js`
3. `app/api/admin/conversations/route.js`
4. `app/api/admin/conversations/[id]/route.js`
5. `app/api/admin/stats/route.js`
6. `app/api/user/profile/password/route.js`
7. And ~44+ more routes...

**Hardcoded Error Examples** (`app/api/admin/companies/route.js`):
```javascript
// Line 33
return NextResponse.json({ error: "Too many requests" }, { status: 429 });

// Line 57
return NextResponse.json({ error: "Failed to fetch companies" }, { status: 500 });

// Line 113
return NextResponse.json({ error: "Company name is required" }, { status: 400 });

// Line 120
return NextResponse.json({ error: "Company name must be at least 2 characters" }, { status: 400 });

// Line 128
return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
```

**Implementation Pattern** (from `docs/i18n-api-errors.md`):
```javascript
// Import the helper
import { createErrorResponse } from '@/lib/i18n/api-errors';

// Instead of:
return NextResponse.json({ error: "Failed to fetch companies" }, { status: 500 });

// Use:
return await createErrorResponse('error.fetch_companies', 500, request);

// With parameters:
return await createErrorResponse('error.name_too_short', 400, request, { min: 2 });
```

**Translation Keys** (Already exist in `locales/*/errors.json`):
- 52 error messages already translated in 3 languages
- May need to add additional keys for validation errors

**Systematic Implementation Plan**:

**Phase 1**: Catalog all API routes (30 min)
```bash
find app/api -name "*.js" -type f > api-routes-list.txt
```

**Phase 2**: Update each route (6-8 hours for ~50 routes)
For each API route:
1. Import the i18n error helper
2. Find all hardcoded error messages
3. Add translation keys to `errors.json` if missing
4. Replace hardcoded errors with `createErrorResponse()` calls
5. Test error responses in all locales

**Phase 3**: Verification (1 hour)
1. Create test script to trigger common errors
2. Verify error messages appear in correct language based on request locale
3. Test with different `Accept-Language` headers

**Estimated Time**:
- ~8 minutes per route × 50 routes = ~6.5 hours
- +1.5 hours for testing/fixes = **8 hours total**

---

## 📋 Translation Keys Status

### Existing Translation Files ✅

**Global Translations** (Complete):
- `locales/en/common.json` - 104 keys (EN, ES, FR)
- `locales/en/auth.json` - 74 keys (EN, ES, FR)
- `locales/en/errors.json` - 52 keys (EN, ES, FR)
- `locales/en/validation.json` - ~15 keys (EN, ES, FR)
- `locales/en/home.json` - 40 keys (EN, ES, FR)
- `locales/en/dashboard.json` - **470+ keys** (EN, ES, FR) ← Very comprehensive!

**App-Specific** (Complete):
- `apps/chat/locales/*/chat.json` - 99 keys (EN, ES, FR)

**Total**: ~854 keys × 3 languages = **~2,562 translations already exist**

### Missing Translation Keys to Add

#### For CompanyForm.jsx
Add to `locales/en/dashboard.json` under `"companies"`:
- `form.basic_info`
- `form.name_label`, `form.name_required`
- `form.plan_*` (4 plan options)
- `form.status_*` (3 status options)
- `form.limits_quotas`
- `form.max_users_*`, `form.max_departments_*`
- `form.billing_details`, `form.billing_email_*`
- `form.subscription_*` (4 subscription statuses)
- `form.save`, `form.cancel`, `form.close`
- `form.update_company`, `form.create_company`

**Estimated**: ~30 new keys

#### For API Error Messages
Review all API routes and add any missing error keys to `locales/*/errors.json`

**Estimated**: ~20-30 new error keys

---

## 🗓️ Implementation Timeline

### Week 1: Critical Fixes (Priority 1)
**Total: 14-17 hours**

| Day | Task | Hours |
|-----|------|-------|
| Day 1 | Fix all navigation issues (locale-aware routing) | 2-3 |
| Day 2 | Departments Page i18n implementation | 3-4 |
| Day 3 | CompanyForm component i18n | 2-3 |
| Day 4 | Department Detail Page i18n | 2-3 |
| Day 5 | User Detail Page i18n | 2-3 |
| Weekend | Testing & fixes for Week 1 work | 2-3 |

### Week 2: Complete Coverage (Priority 2-3)
**Total: 10-13 hours**

| Day | Task | Hours |
|-----|------|-------|
| Day 1 | Complete Companies Page i18n | 1-2 |
| Day 2 | Complete Conversations Page i18n | 1-2 |
| Day 3 | Complete Users Page i18n | 1-2 |
| Day 4-5 | API Error Localization (50+ routes) | 6-8 |
| Weekend | Final testing & documentation | 1-2 |

### Total Estimated Time: 24-30 hours

---

## ✅ Implementation Checklist

### For Each Page (Template)

- [ ] Import i18n hooks
  ```javascript
  import { useTranslations, useLocale } from "next-intl";
  ```
- [ ] Initialize hooks in component
  ```javascript
  const t = useTranslations("dashboard"); // or other namespace
  const locale = useLocale();
  ```
- [ ] Find all hardcoded strings
  ```bash
  grep -n '"[A-Z]' path/to/file.js
  ```
- [ ] Replace strings with translation keys
- [ ] Fix all navigation calls
  ```javascript
  router.push(`/${locale}/path`);
  ```
- [ ] Add missing translation keys to JSON files
- [ ] Copy new keys to ES and FR files
- [ ] Test in all 3 locales:
  - [ ] `/en/page` - English
  - [ ] `/es/page` - Spanish
  - [ ] `/fr/page` - French
- [ ] Test language switcher on page
- [ ] Test error scenarios in all languages
- [ ] Verify no "MISSING_MESSAGE" errors in console

### For Each Component (Template)

- [ ] Import i18n hook
  ```javascript
  import { useTranslations } from "next-intl";
  ```
- [ ] Initialize hook
  ```javascript
  const t = useTranslations("dashboard"); // or other namespace
  ```
- [ ] Find all hardcoded strings
- [ ] Replace with translation keys
- [ ] Add missing keys to JSON files
- [ ] Test component in all pages where it's used
- [ ] Test in all 3 locales

### For Each API Route (Template)

- [ ] Import i18n error helper
  ```javascript
  import { createErrorResponse } from '@/lib/i18n/api-errors';
  ```
- [ ] Find all error responses
  ```bash
  grep -n 'NextResponse.json.*error' path/to/route.js
  ```
- [ ] Add missing error keys to `locales/*/errors.json`
- [ ] Replace hardcoded errors with `createErrorResponse()`
- [ ] Test API errors with different `Accept-Language` headers
  ```bash
  curl -H "Accept-Language: es" http://localhost:3000/api/...
  curl -H "Accept-Language: fr" http://localhost:3000/api/...
  ```

---

## 🧪 Testing Strategy

### Manual Testing Checklist

**For Each Page/Component**:
1. Test in English (`/en/page`)
   - [ ] All text displays correctly
   - [ ] No hardcoded strings visible
   - [ ] Navigation maintains locale

2. Test in Spanish (`/es/page`)
   - [ ] All text translated
   - [ ] Proper grammar/accents
   - [ ] Navigation maintains locale

3. Test in French (`/fr/page`)
   - [ ] All text translated
   - [ ] Proper grammar/accents
   - [ ] Navigation maintains locale

4. Test Language Switcher
   - [ ] Switching updates URL
   - [ ] Content immediately re-renders
   - [ ] Cookie persists selection

5. Test Navigation
   - [ ] All links include locale prefix
   - [ ] Back button maintains locale
   - [ ] Direct URL access works

6. Test Error States
   - [ ] Form validation errors in correct language
   - [ ] API errors in correct language
   - [ ] Loading states in correct language

### Automated Testing (Recommended)

Create test file: `tests/i18n.test.js`

```javascript
describe('i18n Coverage', () => {
  const pages = [
    '/dashboard',
    '/dashboard/users',
    '/dashboard/conversations',
    '/dashboard/companies',
    '/dashboard/departments',
    '/dashboard/analytics',
    '/settings',
  ];

  const locales = ['en', 'es', 'fr'];

  pages.forEach(page => {
    locales.forEach(locale => {
      it(`${page} should render in ${locale}`, () => {
        cy.visit(`/${locale}${page}`);
        cy.url().should('include', `/${locale}${page}`);
        // Add assertions for key content
      });
    });
  });

  it('should maintain locale on navigation', () => {
    cy.visit('/es/dashboard');
    cy.contains('Usuarios').click();
    cy.url().should('include', '/es/dashboard/users');
  });

  it('should show API errors in correct language', () => {
    cy.request({
      url: '/api/admin/companies',
      failOnStatusCode: false,
      headers: {
        'Accept-Language': 'es'
      }
    }).then((response) => {
      expect(response.body.error).to.not.include('Failed'); // Should be Spanish
    });
  });
});
```

---

## 🐛 Known Issues & Solutions

### Issue 1: "MISSING_MESSAGE" Errors
**Symptom**: Console shows `MISSING_MESSAGE: some.key`

**Causes**:
1. Translation key doesn't exist in JSON file
2. JSON file not loaded in `lib/i18n/request.js`
3. Typo in translation key

**Solution**:
1. Check if key exists in `locales/en/[namespace].json`
2. Verify namespace is imported in `lib/i18n/request.js`:
   ```javascript
   messages: {
     ...(await import(`../../locales/${locale}/common.json`)).default,
     auth: (await import(`../../locales/${locale}/auth.json`)).default,
     dashboard: (await import(`../../locales/${locale}/dashboard.json`)).default,
     // ... add new namespace here
   }
   ```
3. Restart dev server after adding new namespace

### Issue 2: Navigation Breaks Locale
**Symptom**: Clicking link changes language back to default

**Cause**: `router.push()` missing locale prefix

**Solution**: Always use:
```javascript
const locale = useLocale();
router.push(`/${locale}/path`);
```

### Issue 3: Component Can't Use useTranslations
**Symptom**: "useTranslations() can only be used in client components"

**Solution**: Add `"use client";` directive at top of file

### Issue 4: Translations Not Updating
**Symptom**: Changed translation but page still shows old text

**Solution**: Restart dev server (Next.js caches translation files)

### Issue 5: API Errors Still in English
**Symptom**: API returns English errors despite user language

**Cause**: API route not using i18n error helper

**Solution**: Import and use `createErrorResponse()` from `@/lib/i18n/api-errors`

---

## 📚 Reference Documentation

### Internal Docs
- **This Plan**: `I18N_RESTORATION_PLAN.md` ← You are here
- **Remaining Work (Original)**: `docs/I18N_REMAINING_WORK.md`
- **Implementation Summary**: `docs/I18N_IMPLEMENTATION_SUMMARY.md`
- **API Errors Guide**: `docs/i18n-api-errors.md`
- **Progress Reports**:
  - `I18N_ADMIN_PAGES_PROGRESS.md`
  - `I18N_ANALYTICS_COMPLETE.md`
  - `I18N_DASHBOARD_COMPLETE.md`

### External Resources
- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Next.js i18n Routing](https://nextjs.org/docs/app/building-your-application/routing/internationalization)

### Key Files to Reference
- **Example Translated Page**: `app/[locale]/(admin)/dashboard/page.js`
- **Example Translated Component**: `components/admin/UserForm.jsx`
- **Translation Structure**: `locales/en/dashboard.json`
- **i18n Config**: `lib/i18n/config.js`
- **Request Config**: `lib/i18n/request.js`
- **Middleware**: `middleware.js`

---

## 🎯 Success Criteria

### Definition of "100% Complete"

A page/component/route is considered fully internationalized when:

1. **Code**:
   - ✅ Imports and uses i18n hooks (`useTranslations`, `useLocale`)
   - ✅ Zero hardcoded English strings (all use `t()` calls)
   - ✅ All navigation includes `/${locale}/` prefix

2. **Translations**:
   - ✅ All translation keys exist in EN, ES, FR files
   - ✅ Spanish translations are accurate (not just copied from EN)
   - ✅ French translations are accurate (not just copied from EN)

3. **Testing**:
   - ✅ Page/component renders correctly in all 3 locales
   - ✅ Language switcher works
   - ✅ Navigation maintains locale
   - ✅ Error messages appear in correct language
   - ✅ No console errors about missing translations

4. **User Experience**:
   - ✅ User can complete all actions in their preferred language
   - ✅ Switching language immediately updates UI
   - ✅ Language preference persists across sessions

### Final Verification

When all tasks complete:
- [ ] Run full test suite in all 3 locales
- [ ] Manually test all admin pages in ES and FR
- [ ] Verify API errors return in correct language
- [ ] Test language switching on every page
- [ ] Check for any remaining hardcoded strings:
  ```bash
  # Search for potential hardcoded strings in pages
  grep -r '"[A-Z][a-z]* [a-z]*"' app/[locale]/ --include="*.js" --include="*.jsx"

  # Search in components
  grep -r '"[A-Z][a-z]* [a-z]*"' components/ --include="*.js" --include="*.jsx"

  # Search for error responses in API routes
  grep -r 'error:' app/api/ --include="*.js"
  ```
- [ ] Update this document with final status
- [ ] Update `I18N_IMPLEMENTATION_SUMMARY.md` to reflect 100% completion

---

## 🎓 Developer Guidelines

### For New Features

When adding new features, always internationalize from the start:

1. **Pages**: Import i18n hooks immediately
2. **Components**: Plan translation keys before coding
3. **API Routes**: Use i18n error helper for all errors
4. **Forms**: Translate labels, placeholders, validation messages
5. **Buttons/Actions**: Use translation keys, not hardcoded text

### Translation Key Naming Convention

Follow this pattern for consistency:

```javascript
// Namespace based on feature area
t("dashboard.users.title")           // Dashboard users section title
t("dashboard.users.add_user")        // Action button
t("dashboard.users.table.name")      // Table column header
t("dashboard.users.form.name_label") // Form field label
t("error.fetch_users")               // Error message
```

**Structure**:
```
[namespace].[feature].[component].[element]
```

### Adding New Locales (Future)

To add a new language (e.g., German):

1. Update config (`lib/i18n/config.js`):
   ```javascript
   export const locales = ['en', 'es', 'fr', 'de'];
   ```

2. Create translation directory:
   ```bash
   mkdir -p locales/de
   ```

3. Copy English files as template:
   ```bash
   for file in locales/en/*.json; do
     cp "$file" "locales/de/$(basename $file)"
   done
   ```

4. Translate all JSON files to German

5. Test thoroughly:
   ```bash
   # Visit pages in German
   http://localhost:3000/de/dashboard
   ```

---

## 📊 Progress Tracking

### Use This Section to Track Progress

| Task | Priority | Status | Hours | Completed |
|------|----------|--------|-------|-----------|
| Fix navigation issues | P1 | ⬜ Not Started | 2-3 | |
| Departments page i18n | P1 | ⬜ Not Started | 3-4 | |
| CompanyForm component i18n | P1 | ⬜ Not Started | 2-3 | |
| Department detail page i18n | P1 | ⬜ Not Started | 2-3 | |
| User detail page i18n | P1 | ⬜ Not Started | 2-3 | |
| Companies page completion | P2 | ⬜ Not Started | 1-2 | |
| Conversations page completion | P2 | ⬜ Not Started | 1-2 | |
| Users page completion | P2 | ⬜ Not Started | 1-2 | |
| API error localization | P3 | ⬜ Not Started | 8-10 | |
| **TOTAL** | | | **24-30** | |

**Update this table as you complete tasks!**

---

## 🏁 Conclusion

This restoration plan provides a **complete roadmap** to achieve 100% i18n coverage across the TestCRUD application. By following this systematic approach, you will:

1. ✅ Fix all critical navigation issues
2. ✅ Complete internationalization of all admin pages
3. ✅ Translate all remaining components
4. ✅ Localize all API error messages
5. ✅ Ensure consistent user experience in English, Spanish, and French

The infrastructure is solid; execution is the remaining challenge. With focused effort following this plan, full i18n coverage is achievable in 24-30 hours of development time.

---

**Plan Created**: November 24, 2025
**Plan Owner**: Development Team
**Status**: Ready to Execute
**Next Action**: Begin Priority 1 tasks (Fix navigation issues)
