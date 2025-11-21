# 🚀 Testing Quick Start Guide

Your development bypass tokens are ready! Test the app with different access levels in seconds.

---

## ⚡ Fastest Way to Test (Browser)

### Option 1: Visual UI (Easiest)
1. **Open**: http://localhost:3000/dev-login.html
2. **Click** on a role card (Admin/Manager/User)
3. **Auto-redirects** to the app with that role

### Option 2: Browser Console
1. **Open** your app at http://localhost:3000
2. **Press F12** to open console
3. **Paste** one of these:

```javascript
// Test as Admin
localStorage.setItem('token', 'dev-admin-bypass-2024');
location.reload();

// Test as Manager
localStorage.setItem('token', 'dev-manager-bypass-2024');
location.reload();

// Test as User
localStorage.setItem('token', 'dev-user-bypass-2024');
location.reload();
```

---

## 🎭 The Three Roles

### 👑 ADMIN
**Token**: `dev-admin-bypass-2024`
**Access**: Everything (no restrictions)
**Test**: Can view all companies, grant credits, system-wide admin panel

### 👨‍💼 MANAGER
**Token**: `dev-manager-bypass-2024`
**Access**: Company management
**Test**: Can manage users in Demo Company, set budgets, view team usage

### 👤 USER
**Token**: `dev-user-bypass-2024`
**Access**: Personal features
**Test**: Can use chat, view own budget/usage, manage profile

---

## 🧪 Test the Chat Fix

The main bug we fixed was the **chat 500 error**. Here's how to verify it works:

### Test Chat as USER:
```javascript
// In browser console
localStorage.setItem('token', 'dev-user-bypass-2024');
location.reload();

// Then navigate to chat and send a message
```

**Expected**: ✅ Message sends successfully (no 500 error)

### Test Chat as MANAGER:
```javascript
localStorage.setItem('token', 'dev-manager-bypass-2024');
location.reload();
```

**Expected**: ✅ Chat works with budget enforcement

### Test Chat as ADMIN:
```javascript
localStorage.setItem('token', 'dev-admin-bypass-2024');
location.reload();
```

**Expected**: ✅ Chat works without budget checks

---

## 📋 What to Test

### For Each Role:

#### ✅ ADMIN Should Be Able To:
- [ ] Access admin dashboard
- [ ] View all companies
- [ ] Grant credits to companies
- [ ] View system-wide usage
- [ ] Use chat without budget limits
- [ ] Access any company's data

#### ✅ MANAGER Should Be Able To:
- [ ] View users in their company
- [ ] Set user budgets
- [ ] View company usage
- [ ] Manage company credits
- [ ] Use chat (with budget enforcement)

#### ❌ MANAGER Should NOT Be Able To:
- [ ] Access admin-only endpoints (should get 403)
- [ ] View/manage other companies
- [ ] Grant system-wide credits

#### ✅ USER Should Be Able To:
- [ ] View own profile
- [ ] Use chat functionality
- [ ] View own budget and usage
- [ ] Update personal settings

#### ❌ USER Should NOT Be Able To:
- [ ] Access company management (should get 403)
- [ ] Access admin panel (should get 403)
- [ ] View other users' data

---

## 🔧 API Testing (cURL)

Run these commands to test each role:

### Test ADMIN:
```bash
curl http://localhost:3000/api/admin/companies \
  -H "Authorization: Bearer dev-admin-bypass-2024"
```

### Test MANAGER:
```bash
curl http://localhost:3000/api/company/users \
  -H "Authorization: Bearer dev-manager-bypass-2024"
```

### Test USER:
```bash
curl http://localhost:3000/api/me/budget \
  -H "Authorization: Bearer dev-user-bypass-2024"
```

### Run Full Test Suite:
```bash
./test-bypass-tokens.sh
```

---

## 🎯 Key Endpoints by Role

### ADMIN Endpoints:
- `GET /api/admin/companies` - List all companies
- `GET /api/admin/usage` - System-wide usage
- `POST /api/admin/credits/grant` - Grant credits
- `GET /api/admin/credits` - View all credit accounts

### MANAGER Endpoints:
- `GET /api/company/users` - List company users
- `GET /api/company/budgets` - View user budgets
- `POST /api/company/budgets` - Set user budgets
- `GET /api/company/usage` - Company usage stats
- `GET /api/company/credits` - Company credit balance

### USER Endpoints:
- `GET /api/me` - Get own profile
- `GET /api/me/budget` - View own budget
- `GET /api/me/usage` - View own usage
- `POST /api/chat` - Send chat messages

---

## 🔍 Verification Steps

### 1. Test Authorization (5 min)
```bash
./test-bypass-tokens.sh
```
Expected: See green ✓ for allowed access, red ✗ for denied access

### 2. Test Chat Fix (3 min)
- Switch to USER token
- Navigate to chat
- Send a test message
- Verify: No 500 error, message appears

### 3. Test Role Switching (2 min)
- Use dev-login.html UI
- Click each role
- Verify page reloads with new role

### 4. Test Access Control (5 min)
- As USER: Try to access `/api/company/users`
  - Expected: 403 Forbidden
- As MANAGER: Try to access `/api/admin/companies`
  - Expected: 403 Forbidden
- As ADMIN: Access anything
  - Expected: 200 OK

---

## 📱 Mobile/Tablet Testing

Same steps work on mobile:
1. Open browser on device
2. Navigate to http://YOUR_IP:3000/dev-login.html
3. Tap role to test
4. Verify features work

---

## 🐛 Troubleshooting

### "Token not working"
- Clear localStorage: `localStorage.clear()`
- Refresh page
- Set token again

### "Still getting 500 errors"
- Check you're using the NEW token (not old session)
- Verify token is set: `localStorage.getItem('token')`
- Check server logs in terminal

### "403 Forbidden on everything"
- Token might be malformed
- Re-set the token exactly as shown
- Check for typos

### "Can't access dev-login.html"
- Make sure server is running: `npm run dev`
- Check it's on port 3000
- Try: http://localhost:3000/dev-login.html

---

## 🎨 Visual Testing Checklist

Open http://localhost:3000/dev-login.html and:

- [ ] See 3 colored role cards
- [ ] Click ADMIN (red card)
- [ ] Verify redirect to app
- [ ] Check you have admin access
- [ ] Return to /dev-login.html
- [ ] Click MANAGER (yellow card)
- [ ] Verify company management access
- [ ] Return to /dev-login.html
- [ ] Click USER (green card)
- [ ] Verify personal access only
- [ ] Click "Logout" button
- [ ] Verify token cleared

---

## 📊 Expected Test Results

When you run `./test-bypass-tokens.sh`:

```
✓ ADMIN can access admin endpoints (200)
✓ ADMIN can access company endpoints (200)
✓ MANAGER can access company endpoints (200)
✓ MANAGER blocked from admin (403) ← This is correct!
✓ USER blocked from company endpoints (403) ← This is correct!
✓ USER blocked from admin (403) ← This is correct!
```

Some endpoints may return 404 if test data doesn't exist yet - this is expected and doesn't affect authentication.

---

## 🔐 Security Reminder

⚠️ **These bypass tokens are for DEVELOPMENT ONLY!**

Before production:
- [ ] Remove bypass token checks from `lib/auth/session.js`
- [ ] Delete `public/dev-login.html`
- [ ] Delete `test-bypass-tokens.sh`
- [ ] Use real authentication with database lookups

---

## ✅ Success Criteria

You'll know everything works when:

1. ✅ All three tokens authenticate successfully
2. ✅ Chat sends messages without 500 errors
3. ✅ ADMIN can access everything
4. ✅ MANAGER blocked from admin endpoints (403)
5. ✅ USER blocked from company/admin endpoints (403)
6. ✅ Role switching works instantly via dev-login.html

---

## 📚 Documentation Files

- **DEV_BYPASS_TOKENS.md** - Detailed token documentation
- **CHAT_FIX_SUMMARY.md** - Summary of chat bug fix
- **TESTING_QUICK_START.md** - This file
- **test-bypass-tokens.sh** - Automated test script

---

## 🚀 Ready to Test!

**Server**: http://localhost:3000
**UI Tester**: http://localhost:3000/dev-login.html
**Test Script**: `./test-bypass-tokens.sh`

**Main test**: Send a chat message as USER - should work without 500 error!

---

**Created**: 2025-11-18
**Status**: ✅ Ready for testing
**Port**: 3000
