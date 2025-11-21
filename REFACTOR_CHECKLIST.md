# Chat Extraction Refactor - Quick Checklist

## 🎯 Quick Reference for Execution

---

## Phase 0: Preparation ✅
- [ ] Create git branch `refactor/chat-app-extraction`
- [ ] Backup database
- [ ] Document current state
- [ ] Run baseline tests
- [ ] **Time: 30 min**

---

## Phase 1: App Structure ✅
- [ ] Create `/apps/chat/` directories
- [ ] Create `apps/chat/config/app.config.js`
- [ ] Create `lib/app-registry/AppRegistry.js`
- [ ] Create `lib/app-registry/index.js`
- [ ] Test app registry
- [ ] **Time: 1 hour**

---

## Phase 2: Extract Models ✅
- [ ] Copy `Conversation.js` to `apps/chat/models/`
- [ ] Copy `Message.js` to `apps/chat/models/`
- [ ] Create `apps/chat/models/index.js`
- [ ] Test models load correctly
- [ ] **Time: 2 hours**

---

## Phase 3: Extract API ✅
- [ ] Copy `/api/conversations` to `apps/chat/api/`
- [ ] Copy `/api/messages` to `apps/chat/api/`
- [ ] Copy `/api/chat` to `apps/chat/api/`
- [ ] Update imports in copied APIs
- [ ] Create proxy routes in original locations
- [ ] Test all API endpoints with curl
- [ ] **Time: 3 hours**

---

## Phase 4: Extract Components ✅
- [ ] Copy `/components/chat` to `apps/chat/components/`
- [ ] Create `apps/chat/components/index.js`
- [ ] Update imports in app routes
- [ ] Test chat UI loads and works
- [ ] **Time: 2 hours**

---

## Phase 5: Refactor User Model ✅
- [ ] Add `appData` field to User schema
- [ ] Create migration script
- [ ] Run migration (dry-run first!)
- [ ] Create app data helper functions
- [ ] Update chat code to use appData
- [ ] Verify data migration
- [ ] **Time: 3 hours**

---

## Phase 6: Testing ✅
- [ ] Test all chat features (checklist in main plan)
- [ ] Check API response times
- [ ] Verify database integrity
- [ ] Run load tests (optional)
- [ ] **Time: 2 hours**

---

## Phase 7: Cleanup ✅
- [ ] Document new structure
- [ ] Create rollback script
- [ ] Final smoke test
- [ ] Commit changes
- [ ] **Time: 1 hour**

---

## 🔍 After Each Phase

Ask yourself:
1. ✅ Did all verification checks pass?
2. ✅ Can I rollback if needed?
3. ✅ Are features still working?
4. ✅ Ready for next phase?

**Only proceed if all YES**

---

## 📊 Progress Tracker

| Phase | Status | Started | Completed | Notes |
|-------|--------|---------|-----------|-------|
| 0 | ⬜ | | | |
| 1 | ⬜ | | | |
| 2 | ⬜ | | | |
| 3 | ⬜ | | | |
| 4 | ⬜ | | | |
| 5 | ⬜ | | | |
| 6 | ⬜ | | | |
| 7 | ⬜ | | | |

Legend: ⬜ Not Started | 🟡 In Progress | ✅ Complete | ❌ Blocked

---

## 🚨 Emergency Contacts

**If something breaks:**
1. Stop immediately
2. Check verification steps
3. Review recent changes
4. Run rollback if needed
5. Document issue in REFACTORING_PLAN.md

---

## 📝 Quick Notes

```
Issue:
Solution:
Time spent:
```

---

**Current Phase: READY TO START**
**Next Step: Phase 0 - Create git branch**
