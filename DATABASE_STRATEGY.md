# Database Strategy for Multi-App Platform

## Date: 2025-11-21

---

## 🎯 Goal

Design database architecture that supports multiple apps while maintaining:
- Data isolation
- Performance
- Scalability
- Easy maintenance

---

## 📊 Strategy Comparison

### **Option 1: Single Database (Monolithic)**

```
testcrud_db (MongoDB)
├── users                    ← Core
├── companies                ← Core
├── departments              ← Core
├── conversations            ← Chat app
├── messages                 ← Chat app
├── lessons                  ← Teaching app (future)
├── courses                  ← Teaching app (future)
├── videos                   ← Video app (future)
└── renders                  ← Video app (future)
```

**Pros:**
- ✅ Simple setup (one connection)
- ✅ Easy transactions across collections
- ✅ Single backup/restore
- ✅ Lower operational overhead
- ✅ Easier local development

**Cons:**
- ❌ All apps share same database
- ❌ Can't scale apps independently
- ❌ Schema changes affect all
- ❌ Harder to remove/migrate apps
- ❌ Security boundary not clear

**Cost:** Low
**Complexity:** Low
**Scalability:** Medium

---

### **Option 2: Single DB with Prefixed Collections (Hybrid)**

```
testcrud_db (MongoDB)
├── users                    ← Core
├── companies                ← Core
├── departments              ← Core
├── chat_conversations       ← Chat app
├── chat_messages            ← Chat app
├── teaching_lessons         ← Teaching app
├── teaching_courses         ← Teaching app
├── video_projects           ← Video app
└── video_renders            ← Video app
```

**Pros:**
- ✅ Same benefits as Option 1
- ✅ Clear app ownership by prefix
- ✅ Easier to identify app data
- ✅ Can migrate one app at a time
- ✅ Namespace isolation

**Cons:**
- ❌ Still same database (shared resources)
- ❌ Can't truly isolate apps
- ❌ Migration requires rename

**Cost:** Low
**Complexity:** Low
**Scalability:** Medium

---

### **Option 3: Database Per App (Microservices)**

```
testcrud_platform_db (MongoDB)
├── users
├── companies
├── departments
└── app_installations

testcrud_chat_db (MongoDB)
├── conversations
├── messages
└── settings

testcrud_teaching_db (MongoDB)
├── lessons
├── courses
└── students

testcrud_video_db (MongoDB)
├── projects
├── renders
└── assets
```

**Pros:**
- ✅ Perfect app isolation
- ✅ Scale each app independently
- ✅ Different DB tech per app (PostgreSQL, Redis, etc.)
- ✅ Easy to remove/migrate apps
- ✅ Clear security boundaries
- ✅ Separate backups per app

**Cons:**
- ❌ Complex setup (multiple connections)
- ❌ Cross-database transactions difficult
- ❌ More connection overhead
- ❌ Need API gateway/service mesh
- ❌ Higher operational cost
- ❌ More complex deployments

**Cost:** High
**Complexity:** High
**Scalability:** Excellent

---

## 🎯 Recommended Strategy: HYBRID APPROACH

### **Phase 1: Prefixed Collections (Now)**
**Timeline:** This refactor (2 days)
**Database:** Single MongoDB with app prefixes

```
Current Collections:
├── users, companies, departments      (Core - no prefix)
├── chat_conversations                 (Chat app)
├── chat_messages                      (Chat app)

Future:
├── teaching_lessons                   (Teaching app)
├── teaching_courses                   (Teaching app)
├── video_projects                     (Video app)
```

**Why this works:**
- ✅ Minimal changes needed now
- ✅ Clear app ownership
- ✅ Easy to implement
- ✅ Can migrate later if needed
- ✅ Low risk

---

### **Phase 2: Separate DBs (Future, if needed)**
**Timeline:** 6-12 months (based on scale)
**Trigger:** When app becomes bottleneck

**Migration path:**
```bash
# Easy migration because of prefixes
mongodump --db=testcrud --collection=chat_conversations
mongorestore --db=testcrud_chat --collection=conversations

# Update connection string
CHAT_DB_URI=mongodb://...testcrud_chat
```

**Code changes needed:** Minimal
- Update connection string in app config
- Already isolated by prefix
- No business logic changes

---

## 🏗️ Implementation for This Refactor

### **User Model Changes**

```javascript
// OLD: Hardcoded chat fields
{
  totalConversations: Number,
  totalMessages: Number,
  preferences: {
    defaultLLMProvider: String
  }
}

// NEW: Generic app data
{
  appData: {
    type: Map,
    of: Schema.Types.Mixed
  }
  // Example data:
  // {
  //   chat: {
  //     totalConversations: 50,
  //     totalMessages: 200,
  //     preferences: { defaultLLMProvider: 'grok' }
  //   }
  // }
}
```

**Benefits:**
- ✅ No new fields per app
- ✅ Generic and scalable
- ✅ Easy to add teaching app later
- ✅ Can migrate to separate DB without changing this

---

### **Collection Naming Convention**

**Core Platform:** No prefix
```
users
companies
departments
groups
payments
invoices
```

**Chat App:** `chat_` prefix
```
chat_conversations
chat_messages
chat_settings
```

**Future Teaching App:** `teaching_` prefix
```
teaching_lessons
teaching_courses
teaching_students
teaching_progress
```

**Future Video App:** `video_` prefix
```
video_projects
video_renders
video_assets
video_timelines
```

---

### **Connection Management**

**Phase 1 (Now):** Single connection
```javascript
// lib/db/mongoose.js
const connection = await mongoose.connect(MONGODB_URI, {
  dbName: MONGODB_DB
});

// All apps use same connection
export default connection;
```

**Phase 2 (Future):** Multiple connections
```javascript
// lib/db/connections.js
const connections = {
  platform: mongoose.createConnection(PLATFORM_DB_URI),
  chat: mongoose.createConnection(CHAT_DB_URI),
  teaching: mongoose.createConnection(TEACHING_DB_URI)
};

export function getConnection(appId) {
  return connections[appId] || connections.platform;
}
```

---

## 📊 Decision Matrix

| Criteria | Single DB | Prefixed | Per-App DB |
|----------|-----------|----------|------------|
| **Setup Complexity** | ✅ Easy | ✅ Easy | ❌ Hard |
| **Development Speed** | ✅ Fast | ✅ Fast | ⚠️ Slower |
| **Scalability** | ⚠️ Medium | ⚠️ Medium | ✅ High |
| **App Isolation** | ❌ None | ⚠️ Logical | ✅ Physical |
| **Migration Ease** | ❌ Hard | ✅ Easy | N/A |
| **Operational Cost** | ✅ Low | ✅ Low | ❌ High |
| **Future-Proof** | ❌ No | ✅ Yes | ✅ Yes |

**Winner: Prefixed Collections** 🏆

---

## 🚀 Migration Plan

### **Step 1: Rename Collections (Optional)**
```javascript
// Script to rename collections (if desired)
db.conversations.renameCollection('chat_conversations');
db.messages.renameCollection('chat_messages');
```

**Note:** Can keep old names for now, add prefixes for new apps

---

### **Step 2: Update Model Registration**
```javascript
// apps/chat/models/Conversation.js

// OLD:
const Conversation = mongoose.model('Conversation', ConversationSchema);

// NEW (with prefix):
const Conversation = mongoose.model('chat_conversations', ConversationSchema);

// OR (keep old name for compatibility):
const Conversation = mongoose.model('Conversation', ConversationSchema);
```

**Decision:** Keep old names for now (backward compatibility)

---

### **Step 3: Future App Structure**
```javascript
// apps/teaching/models/Lesson.js
const Lesson = mongoose.model('teaching_lessons', LessonSchema);

// Automatically uses correct collection
// Easy to migrate to separate DB later
```

---

## 🎯 For This Refactor

**What we'll do:**
1. ✅ Keep current collection names (conversations, messages)
2. ✅ Add `appData` to User model
3. ✅ Organize code in `/apps/chat/`
4. ✅ Single database connection
5. ✅ Document future migration path

**What we WON'T do (yet):**
- ❌ Rename collections (not needed now)
- ❌ Create separate databases (premature)
- ❌ Complex connection management (overkill)

---

## 📈 When to Migrate to Separate Databases?

**Trigger conditions:**
1. **Scale:** Chat app has 100k+ conversations
2. **Performance:** Database becomes bottleneck
3. **Team:** Different teams managing different apps
4. **Requirements:** Need different DB technology (e.g., PostgreSQL for video)
5. **Compliance:** Data residency requirements per app

**Until then:** Single DB with good organization is perfect! ✅

---

## 📝 Summary

**Decision:** Start with **Single Database + Organized Structure**

**Rationale:**
- Right level of complexity for current needs
- Easy to implement (this week)
- Can scale to separate DBs later
- Minimal risk
- Fast development

**Next Step:** Follow REFACTORING_PLAN.md to implement! 🚀

---

## 🔮 Future Considerations

### **Year 1:** Single DB, multiple apps
- Chat, Teaching, Video all in `testcrud` DB
- Organized by code structure
- Good performance

### **Year 2:** Consider separation if:
- Database > 100 GB
- Queries slow (> 1 second)
- Need to scale independently
- Different teams conflict

### **Year 3+:** Microservices architecture
- Each app has own DB
- API gateway
- Service mesh
- Kubernetes deployment

**But for now? Single DB is PERFECT!** ✅
