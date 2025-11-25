# i18n Remaining Work - Implementation Guide

**Status**: 85% Complete (November 22, 2025)
**Remaining**: ~15% (Admin pages, Settings, Account components)

---

## 📊 Executive Summary

### ✅ What's Already Done (85%)
- ✅ **Infrastructure**: next-intl fully configured
- ✅ **Authentication**: All auth pages (login, register, verify, resend)
- ✅ **Home Page**: Complete with navigation, hero, features, footer
- ✅ **Chat App**: Main page + 3 components (ChatMessage, MessageInput, ConversationSidebar)
- ✅ **Dashboard**: Main dashboard page with stats/metrics
- ✅ **Admin Layout**: Sidebar navigation + LanguageSwitcher
- ✅ **Common Components**: Loading component
- ✅ **API Errors**: 52 localized error messages

### ⏳ What Remains (15%)
- ❌ **Admin Pages**: 9 pages (users, conversations, companies, etc.)
- ❌ **Settings Page**: User settings
- ❌ **Account Components**: Tokens, Security, Billing tabs
- ❌ **Admin Components**: UserTable, UserForm, CompanyForm
- ❌ **Common Components**: ErrorBox, Modal (minor)

---

## 🎯 Priority Level Guide

**Priority 1 (High)** - User-facing pages used frequently
**Priority 2 (Medium)** - Admin/management features
**Priority 3 (Low)** - Advanced features, rarely used pages

---

## 📋 Detailed Remaining Work

### **1. Admin Pages (9 pages)**

#### 1.1 Dashboard Users Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/users/page.js`
**Estimated**: 2-3 hours
**Strings to translate**: ~18

**Hardcoded strings to replace**:
```javascript
// Line 38: router.push("/login") → router.push(`/${locale}/login`)
// Line 43: router.push("/chat") → router.push(`/${locale}/chat`)
// Line 99: "Failed to fetch users"
// Line 163: "User updated successfully!"
// Line 213: placeholder="Search by name or email..."
// Line 282: {selectedUser ? "Edit User" : "Add New User"}
// Line 297: title="Confirm Delete"
// Line 321: {formLoading ? "Deleting..." : "Delete User"}
```

**Translation keys needed** (add to `locales/en/dashboard.json`):
```json
{
  "users": {
    "title": "Users Management",
    "search_placeholder": "Search by name or email...",
    "add_user": "Add New User",
    "edit_user": "Edit User",
    "delete_user": "Delete User",
    "deleting": "Deleting...",
    "confirm_delete": "Confirm Delete",
    "user_updated": "User updated successfully!",
    "filter": {
      "role": "Filter by Role",
      "status": "Filter by Status",
      "department": "Filter by Department",
      "company": "Filter by Company",
      "all": "All"
    },
    "table": {
      "name": "Name",
      "email": "Email",
      "role": "Role",
      "status": "Status",
      "department": "Department",
      "company": "Company",
      "actions": "Actions"
    }
  },
  "error": {
    "fetch_users": "Failed to fetch users",
    "save_user": "Failed to save user",
    "delete_user": "Failed to delete user"
  }
}
```

**Steps**:
1. Add `useTranslations` and `useLocale` hooks
2. Fix all `router.push()` calls to include `/${locale}/`
3. Replace hardcoded strings with `t()` calls
4. Add Spanish translations to `locales/es/dashboard.json`
5. Add French translations to `locales/fr/dashboard.json`
6. Test in all 3 locales

---

#### 1.2 Dashboard Conversations Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/conversations/page.js`
**Estimated**: 1.5 hours
**Strings to translate**: ~8

**Hardcoded strings** (check with grep):
```bash
grep -n '"[A-Z]' app/[locale]/(admin)/dashboard/conversations/page.js
```

**Translation keys needed**:
```json
{
  "conversations": {
    "title": "Conversations Management",
    "view_messages": "View Messages",
    "delete_conversation": "Delete Conversation",
    "table": {
      "name": "Conversation Name",
      "user": "User",
      "messages": "Messages",
      "last_message": "Last Message",
      "created": "Created",
      "actions": "Actions"
    }
  }
}
```

---

#### 1.3 Dashboard Companies Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/companies/page.js`
**Estimated**: 2 hours
**Strings to translate**: ~5

**Translation keys needed**:
```json
{
  "companies": {
    "title": "Companies Management",
    "add_company": "Add New Company",
    "edit_company": "Edit Company",
    "delete_company": "Delete Company",
    "table": {
      "name": "Company Name",
      "users": "Users",
      "status": "Status",
      "created": "Created",
      "actions": "Actions"
    }
  }
}
```

---

#### 1.4 Dashboard Departments Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/departments/page.js`
**Estimated**: 2 hours
**Strings to translate**: ~14

**Translation keys needed**:
```json
{
  "departments": {
    "title": "Departments Management",
    "add_department": "Add New Department",
    "edit_department": "Edit Department",
    "delete_department": "Delete Department",
    "table": {
      "name": "Department Name",
      "company": "Company",
      "manager": "Manager",
      "users": "Users",
      "budget": "Budget",
      "status": "Status",
      "actions": "Actions"
    }
  }
}
```

---

#### 1.5 Dashboard Analytics Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/analytics/page.js`
**Estimated**: 1 hour
**Strings to translate**: ~2

**Translation keys needed**:
```json
{
  "analytics": {
    "title": "Analytics",
    "coming_soon": "Analytics features coming soon..."
  }
}
```

---

#### 1.6 User Detail Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/users/[id]/page.js`
**Estimated**: 2 hours
**Strings to translate**: ~12

**Translation keys needed**:
```json
{
  "user_detail": {
    "title": "User Details",
    "edit": "Edit User",
    "delete": "Delete User",
    "activity": "Activity Log",
    "conversations": "User Conversations",
    "info": {
      "name": "Name",
      "email": "Email",
      "role": "Role",
      "status": "Status",
      "department": "Department",
      "company": "Company",
      "created": "Created At",
      "last_login": "Last Login"
    }
  }
}
```

---

#### 1.7 Department Detail Page **[Priority 2]**
**File**: `app/[locale]/(admin)/dashboard/departments/[id]/page.js`
**Estimated**: 2 hours
**Strings to translate**: ~10

**Translation keys needed**:
```json
{
  "department_detail": {
    "title": "Department Details",
    "edit": "Edit Department",
    "delete": "Delete Department",
    "users": "Department Users",
    "budget": "Budget Information"
  }
}
```

---

#### 1.8 Settings Page **[Priority 1]**
**File**: `app/[locale]/(admin)/settings/page.js`
**Estimated**: 2 hours
**Strings to translate**: ~11

**Translation keys needed** (create new file `locales/en/settings.json`):
```json
{
  "title": "Settings",
  "tabs": {
    "general": "General",
    "llm_providers": "LLM Providers",
    "appearance": "Appearance",
    "notifications": "Notifications"
  },
  "llm": {
    "title": "LLM Provider Settings",
    "provider": "Provider",
    "api_key": "API Key",
    "model": "Model",
    "save": "Save Settings",
    "test_connection": "Test Connection"
  },
  "success": {
    "saved": "Settings saved successfully"
  },
  "error": {
    "fetch": "Failed to fetch settings",
    "save": "Failed to save settings"
  }
}
```

**Copy to ES & FR**:
```bash
cp locales/en/settings.json locales/es/settings.json
cp locales/en/settings.json locales/fr/settings.json
# Then translate manually
```

---

#### 1.9 Account Page **[Priority 1]**
**File**: `app/[locale]/(admin)/account/page.js`
**Estimated**: 1 hour (routing already fixed, just needs content)
**Strings to translate**: ~10

**Translation keys needed** (add to existing or create `locales/en/account.json`):
```json
{
  "title": "My Account",
  "tabs": {
    "profile": "Profile",
    "tokens": "API Tokens",
    "security": "Security",
    "billing": "Billing"
  },
  "profile": {
    "name": "Name",
    "email": "Email",
    "save": "Save Changes"
  }
}
```

---

### **2. Admin Components (3 components)**

#### 2.1 UserTable Component **[Priority 2]**
**File**: `components/admin/UserTable.jsx`
**Estimated**: 1 hour

**What to translate**:
- Table headers (Name, Email, Role, Status, Actions)
- Action button labels (Edit, Delete, View)
- Empty state message

**Add to component**:
```javascript
import { useTranslations } from "next-intl";

export default function UserTable({ users, onEdit, onDelete }) {
  const t = useTranslations("dashboard");

  // Use t("users.table.name"), t("users.table.email"), etc.
}
```

---

#### 2.2 UserForm Component **[Priority 2]**
**File**: `components/admin/UserForm.jsx`
**Estimated**: 1.5 hours

**What to translate**:
- Form labels (Name, Email, Password, Role, etc.)
- Button labels (Save, Cancel)
- Validation messages
- Placeholders

**Translation keys** (add to `dashboard.json`):
```json
{
  "users": {
    "form": {
      "name_label": "Full Name",
      "name_placeholder": "Enter full name",
      "email_label": "Email Address",
      "email_placeholder": "user@example.com",
      "password_label": "Password",
      "password_placeholder": "Leave blank to keep current",
      "role_label": "Role",
      "department_label": "Department",
      "company_label": "Company",
      "status_label": "Status",
      "save": "Save User",
      "cancel": "Cancel"
    }
  }
}
```

---

#### 2.3 CompanyForm Component **[Priority 2]**
**File**: `components/admin/CompanyForm.jsx`
**Estimated**: 1 hour

**What to translate**:
- Form labels (Company Name, Status, etc.)
- Button labels
- Validation messages

---

### **3. Account Components (3 components)**

#### 3.1 TokensTab Component **[Priority 3]**
**File**: `components/account/TokensTab.jsx`
**Estimated**: 1 hour

**Translation keys** (add to `account.json`):
```json
{
  "tokens": {
    "title": "API Tokens",
    "generate": "Generate New Token",
    "revoke": "Revoke",
    "name": "Token Name",
    "created": "Created",
    "last_used": "Last Used",
    "never": "Never"
  }
}
```

---

#### 3.2 SecurityTab Component **[Priority 3]**
**File**: `components/account/SecurityTab.jsx`
**Estimated**: 1 hour

**Translation keys**:
```json
{
  "security": {
    "title": "Security Settings",
    "change_password": "Change Password",
    "current_password": "Current Password",
    "new_password": "New Password",
    "confirm_password": "Confirm Password",
    "two_factor": "Two-Factor Authentication",
    "enable_2fa": "Enable 2FA"
  }
}
```

---

#### 3.3 BillingTab Component **[Priority 3]**
**File**: `components/account/BillingTab.jsx`
**Estimated**: 1 hour

**Translation keys**:
```json
{
  "billing": {
    "title": "Billing Information",
    "plan": "Current Plan",
    "payment_method": "Payment Method",
    "invoices": "Invoices",
    "download": "Download"
  }
}
```

---

### **4. Common Components (Minor)**

#### 4.1 ErrorBox Component **[Priority 3]**
**File**: `components/common/ErrorBox.jsx`
**Estimated**: 15 minutes

**Note**: Already displays passed `message` prop, but close button is hardcoded (✕ symbol).
**Action**: No translation needed - uses icon.

---

#### 4.2 Modal Component **[Priority 3]**
**File**: `components/common/Modal.jsx`
**Estimated**: 15 minutes

**Note**: Title is passed as prop. Close button uses (✕ symbol).
**Action**: No translation needed - uses icon.

---

## 🔧 Implementation Pattern

### Standard Pattern for Pages

```javascript
"use client";

import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";

export default function YourPage() {
  const t = useTranslations("dashboard"); // or "settings", "account"
  const locale = useLocale();
  const router = useRouter();

  // Fix all navigation
  router.push(`/${locale}/path`);

  // Replace all strings
  const title = t("users.title");
  const buttonLabel = t("users.add_user");

  // Error messages
  throw new Error(t("error.fetch_users"));

  return (
    <div>
      <h1>{title}</h1>
      <button>{buttonLabel}</button>
    </div>
  );
}
```

### Standard Pattern for Components

```javascript
"use client";

import { useTranslations } from "next-intl";

export default function YourComponent({ ...props }) {
  const t = useTranslations("dashboard");

  return (
    <div>
      <label>{t("users.form.name_label")}</label>
      <input placeholder={t("users.form.name_placeholder")} />
    </div>
  );
}
```

---

## 📝 Translation File Updates Needed

### Update `lib/i18n/request.js` for new files

When you create new translation files (settings.json, account.json), add them here:

```javascript
export default getRequestConfig(async ({ requestLocale }) => {
  return {
    locale,
    messages: {
      ...(await import(`../../locales/${locale}/common.json`)).default,
      auth: (await import(`../../locales/${locale}/auth.json`)).default,
      errors: (await import(`../../locales/${locale}/errors.json`)).default,
      validation: (await import(`../../locales/${locale}/validation.json`)).default,
      home: (await import(`../../locales/${locale}/home.json`)).default,
      dashboard: (await import(`../../locales/${locale}/dashboard.json`)).default,
      settings: (await import(`../../locales/${locale}/settings.json`)).default, // ADD
      account: (await import(`../../locales/${locale}/account.json`)).default,   // ADD
      chat: (await import(`../../apps/chat/locales/${locale}/chat.json`)).default,
    },
  };
});
```

---

## 🧪 Testing Checklist

For each page/component you translate:

- [ ] Test in English (/en/)
- [ ] Test in Spanish (/es/)
- [ ] Test in French (/fr/)
- [ ] Test language switcher
- [ ] Test all navigation maintains locale
- [ ] Test error messages appear in correct language
- [ ] Test form validation in all languages
- [ ] Test with browser back button (maintains locale)
- [ ] Test deep linking with locale prefix

---

## 📦 Quick Start Commands

### Find hardcoded strings in a file:
```bash
grep -n '"[A-Z]' app/[locale]/(admin)/dashboard/users/page.js
```

### Check if component uses i18n:
```bash
grep "useTranslations" components/admin/UserForm.jsx
```

### Test specific locale route:
```
http://localhost:3000/en/dashboard/users
http://localhost:3000/es/dashboard/users
http://localhost:3000/fr/dashboard/users
```

---

## ⏱️ Time Estimates

| Task | Estimated Time |
|------|----------------|
| Dashboard Users Page | 2-3 hours |
| Dashboard Conversations | 1.5 hours |
| Dashboard Companies | 2 hours |
| Dashboard Departments | 2 hours |
| Dashboard Analytics | 1 hour |
| User Detail Page | 2 hours |
| Department Detail Page | 2 hours |
| Settings Page | 2 hours |
| Account Page | 1 hour |
| UserTable Component | 1 hour |
| UserForm Component | 1.5 hours |
| CompanyForm Component | 1 hour |
| Account Components (3) | 3 hours |
| **Total** | **~21-23 hours** |

---

## 🎯 Suggested Order of Implementation

1. **Settings Page** (Priority 1 - user-facing)
2. **Account Page** (Priority 1 - user-facing)
3. **Dashboard Users Page** (most complex admin page)
4. **UserForm + UserTable Components** (needed for users page)
5. **Dashboard Conversations Page**
6. **Dashboard Companies Page**
7. **CompanyForm Component**
8. **Dashboard Departments Page**
9. **Dashboard Analytics Page**
10. **User/Department Detail Pages**
11. **Account Components** (Tokens, Security, Billing)

---

## 📚 Reference Files

- **Main i18n config**: `lib/i18n/config.js`
- **Request config**: `lib/i18n/request.js`
- **Middleware**: `middleware.js`
- **Example translated page**: `app/[locale]/(admin)/dashboard/page.js`
- **Example translated component**: `components/chat/ChatMessage.jsx`
- **Translation files**: `locales/*/` and `apps/chat/locales/*/`

---

## 🐛 Common Issues & Solutions

### Issue: "MISSING_MESSAGE" error
**Solution**: Make sure translation file is loaded in `lib/i18n/request.js`

### Issue: Navigation breaks locale
**Solution**: Always use `router.push(\`/${locale}/path\`)`

### Issue: Translation not updating
**Solution**: Restart dev server after editing translation files

### Issue: Component can't use useTranslations
**Solution**: Add "use client" directive at top of file

---

## ✅ Definition of Done

A page/component is considered "fully translated" when:

1. ✅ All hardcoded English strings replaced with `t()` calls
2. ✅ All navigation uses `/${locale}/` prefix
3. ✅ Translation keys added to EN/ES/FR files
4. ✅ Component imports `useTranslations` hook
5. ✅ Tested in all 3 locales
6. ✅ No console errors related to missing translations
7. ✅ Language switcher works on the page
8. ✅ Error messages appear in correct language

---

## 📞 Need Help?

- **next-intl docs**: https://next-intl-docs.vercel.app/
- **Implementation summary**: `docs/I18N_IMPLEMENTATION_SUMMARY.md`
- **API errors guide**: `docs/i18n-api-errors.md`
- **Translation examples**: Look at already-translated pages in `app/[locale]/`

---

**Last Updated**: November 22, 2025
**Current Status**: 85% Complete
**Next Milestone**: 100% (All pages and components translated)
