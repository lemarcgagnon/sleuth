# Testing Plan: Chat App Refactoring & Internationalization

## 🎯 Objective
Verify that the recent refactoring of the Chat App into a standalone module (`apps/chat`) and the Internationalization (i18n) of the Dashboard have been implemented correctly without regressions.

## 🛠️ Phase 1: Manual Verification (Immediate)

### 1. Chat App Functionality
**Goal:** Ensure the Chat App works via the new proxy routes.
- [ ] **Login as User:** Use `dev-login.html` -> User.
- [ ] **Navigate to Chat:** Go to `/chat`.
- [ ] **Send Message:** Type a message and send. Verify response from AI (mock or real).
- [ ] **Check History:** Verify the message appears in the conversation list.
- [ ] **Create Conversation:** Click "New Chat". Verify new conversation is created.
- [ ] **Delete Conversation:** Delete a conversation. Verify it disappears.
- [ ] **Verify Network Requests:** Open Browser DevTools -> Network. Ensure requests go to `/api/chat`, `/api/conversations`, etc., and return 200 OK.

### 2. Admin Dashboard Internationalization
**Goal:** Ensure all Dashboard pages are translated and functional in supported languages.
- [ ] **Login as Admin:** Use `dev-login.html` -> Admin.
- [ ] **Navigate to Users:** `/dashboard/users`.
- [ ] **Switch Language:** Change URL to `/fr/dashboard/users` and `/es/dashboard/users`.
    - [ ] Verify Title ("Gestion des Utilisateurs", "Gestión de Usuarios").
    - [ ] Verify Table Headers.
    - [ ] Verify Buttons ("Ajouter", "Agregar").
- [ ] **Navigate to Departments:** `/dashboard/departments`.
    - [ ] Verify Translations in EN, FR, ES.
- [ ] **Check Missing Keys:** Look for any `dashboard.key.missing` text on the UI.

### 3. Admin Functionality (Regression Test)
**Goal:** Ensure Admin features still work despite the "Blocked Model" issue.
- [ ] **View Users List:** Verify users are loaded.
- [ ] **View Conversations:** Navigate to `/dashboard/conversations`. Verify list loads (this uses the old model path).
- [ ] **View Stats:** Verify Dashboard stats load.

## 🤖 Phase 2: Automated API Testing (Recommended)

### 1. Extend Shell Script
Update `test-bypass-tokens.sh` to include Chat API tests.
```bash
# Add to test-bypass-tokens.sh
test_endpoint "USER" "$USER_TOKEN" "/api/conversations" "GET" "200"
test_endpoint "USER" "$USER_TOKEN" "/api/chat" "POST" "400" # 400 expected for empty body
```

### 2. Setup Jest Framework
The project has a `__tests__` directory but no test runner installed.
**Action:** Install Jest and configure it to run the existing tests.
```bash
npm install --save-dev jest supertest mongodb-memory-server
```

## 📋 Test Cases for Chat Refactoring

| Feature | Endpoint | Expected Result | Notes |
| :--- | :--- | :--- | :--- |
| **List Conversations** | `GET /api/conversations` | 200 OK, JSON Array | Should use proxy -> `apps/chat` |
| **Create Conversation** | `POST /api/conversations` | 201 Created | Should use proxy -> `apps/chat` |
| **Send Message** | `POST /api/chat` | 200 OK | Should use proxy -> `apps/chat` |
| **Get Messages** | `GET /api/messages?conversationId=...` | 200 OK | Should use proxy -> `apps/chat` |

## 📋 Test Cases for Internationalization

| Page | Language | Key Element | Expected Text |
| :--- | :--- | :--- | :--- |
| **Users** | FR | Title | "Gestion des Utilisateurs" |
| **Users** | ES | Title | "Gestión de Usuarios" |
| **Departments** | FR | Title | "Gestion des Départements" |
| **Departments** | ES | Title | "Gestión de Departamentos" |

## 🚀 Execution Plan
1.  Run `test-bypass-tokens.sh` to verify basic API health.
2.  Perform Manual Verification steps in Browser.
3.  (Optional) Install Jest and run `__tests__`.
