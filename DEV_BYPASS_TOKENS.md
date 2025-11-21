# Development Bypass Tokens - Testing Guide

**⚠️ SECURITY WARNING**: These bypass tokens are for **DEVELOPMENT ONLY**. Remove or disable them before deploying to production!

---

## Available Bypass Tokens

### 1. 👑 ADMIN Token
**Token**: `dev-admin-bypass-2024`
**Role**: `admin`
**Company**: None (full system access)
**Email**: admin@devtest.com
**Use Case**: Testing admin-only features, managing all companies, system-wide operations

### 2. 👨‍💼 MANAGER Token
**Token**: `dev-manager-bypass-2024`
**Role**: `manager`
**Company**: Demo Company (ID: 673c1234567890abcdef1001)
**Email**: manager@devtest.com
**Use Case**: Testing company management, user budgets, team oversight

### 3. 👤 USER Token
**Token**: `dev-user-bypass-2024`
**Role**: `user`
**Company**: Demo Company (ID: 673c1234567890abcdef1001)
**Email**: user@devtest.com
**Use Case**: Testing regular user features, chat, personal settings

---

## How to Use Bypass Tokens

### Method 1: Browser Console (Recommended for UI Testing)

Open your browser console (F12) and run:

#### Test as ADMIN:
```javascript
localStorage.setItem('token', 'dev-admin-bypass-2024');
location.reload();
```

#### Test as MANAGER:
```javascript
localStorage.setItem('token', 'dev-manager-bypass-2024');
location.reload();
```

#### Test as USER:
```javascript
localStorage.setItem('token', 'dev-user-bypass-2024');
location.reload();
```

#### Clear token (logout):
```javascript
localStorage.removeItem('token');
location.reload();
```

---

### Method 2: cURL (API Testing)

#### Test as ADMIN:
```bash
curl -X GET http://localhost:3002/api/me \
  -H "Authorization: Bearer dev-admin-bypass-2024"
```

#### Test as MANAGER:
```bash
curl -X GET http://localhost:3002/api/company/users \
  -H "Authorization: Bearer dev-manager-bypass-2024"
```

#### Test as USER:
```bash
curl -X POST http://localhost:3002/api/chat \
  -H "Authorization: Bearer dev-user-bypass-2024" \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello!", "conversationId": "673c1234567890abcdef2001"}'
```

---

### Method 3: Postman / Insomnia

1. Create a new request
2. Add header: `Authorization: Bearer dev-admin-bypass-2024`
3. Send request

---

## Access Control Matrix

| Feature | ADMIN | MANAGER | USER |
|---------|-------|---------|------|
| View own profile | ✅ | ✅ | ✅ |
| Chat functionality | ✅ | ✅ | ✅ |
| View own usage | ✅ | ✅ | ✅ |
| View own budget | ✅ | ✅ | ✅ |
| Manage company users | ✅ | ✅ (own company) | ❌ |
| Set user budgets | ✅ | ✅ (own company) | ❌ |
| View company usage | ✅ | ✅ (own company) | ❌ |
| Manage company credits | ✅ | ✅ (own company) | ❌ |
| View all companies | ✅ | ❌ | ❌ |
| Create companies | ✅ | ❌ | ❌ |
| Grant system credits | ✅ | ❌ | ❌ |
| View system usage | ✅ | ❌ | ❌ |

---

## Test Scenarios

### Scenario 1: Test ADMIN Access

```bash
# 1. Get profile
curl http://localhost:3002/api/me \
  -H "Authorization: Bearer dev-admin-bypass-2024"

# 2. List all companies
curl http://localhost:3002/api/admin/companies \
  -H "Authorization: Bearer dev-admin-bypass-2024"

# 3. View system usage
curl http://localhost:3002/api/admin/usage \
  -H "Authorization: Bearer dev-admin-bypass-2024"

# 4. Grant credits (example)
curl -X POST http://localhost:3002/api/admin/credits/grant \
  -H "Authorization: Bearer dev-admin-bypass-2024" \
  -H "Content-Type: application/json" \
  -d '{"companyId": "673c1234567890abcdef1001", "amount": 10000, "reason": "Test grant"}'
```

**Expected**: ✅ All requests succeed

---

### Scenario 2: Test MANAGER Access

```bash
# 1. Get profile
curl http://localhost:3002/api/me \
  -H "Authorization: Bearer dev-manager-bypass-2024"

# 2. List company users
curl http://localhost:3002/api/company/users \
  -H "Authorization: Bearer dev-manager-bypass-2024"

# 3. View company budgets
curl http://localhost:3002/api/company/budgets \
  -H "Authorization: Bearer dev-manager-bypass-2024"

# 4. Try to access admin endpoint (should FAIL)
curl http://localhost:3002/api/admin/companies \
  -H "Authorization: Bearer dev-manager-bypass-2024"
```

**Expected**:
- ✅ Company endpoints succeed
- ❌ Admin endpoints return 403 Forbidden

---

### Scenario 3: Test USER Access

```bash
# 1. Get profile
curl http://localhost:3002/api/me \
  -H "Authorization: Bearer dev-user-bypass-2024"

# 2. View own budget
curl http://localhost:3002/api/me/budget \
  -H "Authorization: Bearer dev-user-bypass-2024"

# 3. View own usage
curl http://localhost:3002/api/me/usage \
  -H "Authorization: Bearer dev-user-bypass-2024"

# 4. Try to access company management (should FAIL)
curl http://localhost:3002/api/company/users \
  -H "Authorization: Bearer dev-user-bypass-2024"
```

**Expected**:
- ✅ Personal endpoints succeed
- ❌ Company/Admin endpoints return 403 Forbidden

---

### Scenario 4: Test Chat with Different Roles

#### As ADMIN (no budget enforcement):
```bash
curl -X POST http://localhost:3002/api/chat \
  -H "Authorization: Bearer dev-admin-bypass-2024" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello from admin!",
    "conversationId": "673c1234567890abcdef2001"
  }'
```

#### As MANAGER (with budget enforcement):
```bash
curl -X POST http://localhost:3002/api/chat \
  -H "Authorization: Bearer dev-manager-bypass-2024" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello from manager!",
    "conversationId": "673c1234567890abcdef2002"
  }'
```

#### As USER (with budget enforcement):
```bash
curl -X POST http://localhost:3002/api/chat \
  -H "Authorization: Bearer dev-user-bypass-2024" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello from user!",
    "conversationId": "673c1234567890abcdef2003"
  }'
```

---

## Browser Testing Quick Start

### Step 1: Open Application
Navigate to: `http://localhost:3002`

### Step 2: Open Browser Console
Press `F12` or right-click → Inspect → Console

### Step 3: Set Token
```javascript
// Test as ADMIN
localStorage.setItem('token', 'dev-admin-bypass-2024');
location.reload();
```

### Step 4: Navigate and Test
- Try accessing different pages
- Test features based on role
- Check console for errors

### Step 5: Switch Roles
```javascript
// Switch to MANAGER
localStorage.setItem('token', 'dev-manager-bypass-2024');
location.reload();

// Switch to USER
localStorage.setItem('token', 'dev-user-bypass-2024');
location.reload();
```

---

## Verification Checklist

### ADMIN Role:
- [ ] Can access `/api/admin/*` endpoints
- [ ] Can view all companies
- [ ] Can grant credits to any company
- [ ] Can view system-wide usage
- [ ] No company restrictions
- [ ] Chat works without budget checks

### MANAGER Role:
- [ ] Can access `/api/company/*` endpoints for own company
- [ ] Can list users in own company
- [ ] Can set budgets for users in own company
- [ ] Can view company usage
- [ ] Cannot access admin endpoints (403)
- [ ] Cannot access other companies' data
- [ ] Chat works with budget enforcement

### USER Role:
- [ ] Can access `/api/me/*` endpoints
- [ ] Can view own profile, budget, usage
- [ ] Can use chat functionality
- [ ] Cannot access company management (403)
- [ ] Cannot access admin endpoints (403)
- [ ] Chat works with budget enforcement

---

## Token Details

### Token Structure
Each bypass token returns:
```javascript
{
  userId: "673c1234567890abcdef000X",  // Unique per role
  email: "role@devtest.com",             // Role-specific email
  role: "admin|manager|user",            // Access level
  companyId: "673c..." | null            // Company context
}
```

### Company IDs
- **Demo Company**: `673c1234567890abcdef1001`
- Manager and User both belong to Demo Company
- Admin has no company (null) for unrestricted access

---

## Troubleshooting

### Token Not Working?
1. Check you're using the correct token string
2. Ensure no extra spaces
3. Check Authorization header format: `Bearer <token>`
4. Verify dev server is running on correct port

### Getting 401 Unauthorized?
1. Token might not be set correctly
2. Check browser localStorage: `localStorage.getItem('token')`
3. Verify header is included in request

### Getting 403 Forbidden?
✅ **This is expected!** The role doesn't have permission for that resource.
- Check the Access Control Matrix above
- Ensure you're using the right token for the operation

### Chat Returns 500?
1. Make sure you're using a valid conversationId
2. Check if LLM provider is configured (GROK_API_KEY in .env.local)
3. Look at server console for detailed error

---

## Security Notes

⚠️ **CRITICAL**: These bypass tokens should **NEVER** be enabled in production!

### Before Production Deployment:
1. Remove or comment out the bypass token checks in `lib/auth/session.js`
2. Use environment variable to disable: `if (process.env.NODE_ENV === 'development')`
3. Implement proper authentication with real user database lookups
4. Use secure JWT signing with strong secret
5. Add rate limiting for auth endpoints

### Current Implementation:
```javascript
// DEVELOPMENT ONLY - Remove in production!
if (token === "dev-admin-bypass-2024") {
  return { userId: "...", role: "admin", ... };
}
```

### Production Implementation:
```javascript
// Production - verify against database
if (process.env.NODE_ENV === 'development') {
  // bypass tokens here
}
// Always verify real JWT
return jwt.verify(token, JWT_SECRET);
```

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────┐
│  🔐 DEV BYPASS TOKENS - QUICK REFERENCE             │
├─────────────────────────────────────────────────────┤
│                                                      │
│  👑 ADMIN: dev-admin-bypass-2024                    │
│     Full system access, no restrictions             │
│                                                      │
│  👨‍💼 MANAGER: dev-manager-bypass-2024                │
│     Company management, user budgets                │
│                                                      │
│  👤 USER: dev-user-bypass-2024                      │
│     Regular access, personal settings               │
│                                                      │
│  Usage in browser console:                          │
│  localStorage.setItem('token', 'dev-xxx-2024')     │
│  location.reload()                                  │
│                                                      │
│  Usage in API calls:                                │
│  -H "Authorization: Bearer dev-xxx-2024"           │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

**Created**: 2025-11-18
**Server**: http://localhost:3000
**Status**: ✅ Ready for testing

## Test Results

✅ **Authorization Working**:
- Admin can access admin endpoints
- Manager can access company endpoints (403 from admin)
- User blocked from company/admin endpoints (403)

⚠️ Some personal endpoints return 404 because test users don't exist in DB yet. This is expected and doesn't affect authentication testing.
