# Multi-App Platform Architecture

## Overview

This document describes the refactored architecture that transforms the monolithic chat application into a modular, scalable multi-app platform. The new structure supports multiple independent applications (chat, teaching, video, etc.) while maintaining shared infrastructure and user management.

## Architecture Principles

1. **Modularity**: Each app is self-contained with its own models, APIs, components, and configuration
2. **Scalability**: Apps can be added, removed, or scaled independently
3. **Maintainability**: Clear separation of concerns with well-defined boundaries
4. **Backward Compatibility**: Legacy APIs and data structures preserved during transition
5. **Extensibility**: New apps can be added following the established pattern

## Directory Structure

```
/
├── apps/                          # Multi-app container
│   └── chat/                      # Chat application
│       ├── config/
│       │   └── app.config.js      # App manifest (metadata, routes, permissions)
│       ├── models/
│       │   ├── Conversation.js    # Chat-specific models
│       │   ├── Message.js
│       │   └── index.js           # Model exports
│       ├── api/
│       │   ├── conversations/     # API routes
│       │   ├── messages/
│       │   ├── chat/
│       │   └── admin/
│       └── components/
│           └── chat/              # React components
│               ├── ChatMessage.jsx
│               ├── ConversationSidebar.jsx
│               └── MessageInput.jsx
│
├── lib/
│   └── app-registry/              # Core app management system
│       ├── AppRegistry.js         # App registry singleton
│       ├── app-data-helpers.js    # User appData helpers
│       └── index.js               # Registry exports
│
├── models/
│   └── User.js                    # Shared user model with appData
│
├── app/                           # Next.js app directory
│   └── api/                       # Proxy routes for backward compatibility
│       ├── conversations/
│       ├── messages/
│       └── chat/
│
└── scripts/
    ├── migrate-chat-data-to-appdata.js  # Migration scripts
    └── verify-database-integrity.js      # Verification scripts
```

## Core Components

### 1. App Registry System

**Location**: `lib/app-registry/AppRegistry.js`

The App Registry is the central system that manages all apps in the platform.

**Features**:
- App registration and discovery
- Configuration management
- Route mapping
- Permission management
- App lifecycle control

**Usage**:
```javascript
import { AppRegistry } from '@/lib/app-registry';

// Initialize registry
await AppRegistry.initialize();

// Get app configuration
const chatApp = AppRegistry.getApp('chat');

// Get all enabled apps
const enabledApps = AppRegistry.getEnabledApps();
```

### 2. App Configuration

**Location**: `apps/chat/config/app.config.js`

Each app has a configuration file that defines:
- Metadata (id, name, version, icon, color)
- User fields and data structure
- Routes (user-facing and admin)
- API endpoints
- Permissions and RBAC
- Billing/subscription requirements

**Example**:
```javascript
export const chatAppConfig = {
  id: 'chat',
  name: 'AI Chat Assistant',
  version: '1.0.0',
  enabled: true,
  routes: {
    user: '/chat',
    admin: '/admin/chat'
  },
  permissions: {
    minRole: 'user',
    plans: ['free', 'starter', 'pro', 'enterprise']
  }
};
```

### 3. User AppData System

**Location**: `models/User.js` + `lib/app-registry/app-data-helpers.js`

The User model now includes an `appData` field (Map type) for storing app-specific data.

**Structure**:
```javascript
{
  appData: {
    chat: {
      totalConversations: 50,
      totalMessages: 200,
      preferences: {
        defaultLLMProvider: 'grok',
        theme: 'light'
      }
    },
    teaching: {
      totalLessons: 10,
      totalStudents: 5,
      preferences: { ... }
    }
  }
}
```

**Helper Functions**:
```javascript
import { getChatData, updateChatData, incrementChatCounter } from '@/lib/app-registry/app-data-helpers';

// Get chat data
const chatData = getChatData(user);

// Update chat preferences
updateChatData(user, { preferences: { theme: 'dark' } });

// Increment counters
incrementChatCounter(user, 'totalMessages', 1);
await user.save();
```

### 4. Backward Compatibility Layer

**Location**: `app/api/*/route.js` (proxy routes)

Original API routes now act as proxies to the new app-specific routes, ensuring existing clients continue to work without changes.

**Example**:
```javascript
// app/api/conversations/route.js
import * as chatConversationsAPI from '@/apps/chat/api/conversations/route.js';

export const GET = chatConversationsAPI.GET;
export const POST = chatConversationsAPI.POST;
```

## Database Strategy

### Current: Single Database (Hybrid)

- **Approach**: All apps share one database with logical separation
- **Collections**: Prefixed by app (e.g., `chat_conversations`, `teaching_lessons`)
- **Users**: Single shared User collection with `appData` Map
- **Advantages**:
  - Simple to manage
  - Easy cross-app queries
  - Lower cost
  - Shared authentication

### Future: Separate Databases (Optional)

The architecture supports migration to separate databases per app:
- Each app gets its own database
- User authentication remains centralized
- Apps reference users via userId
- Cross-app queries via API layer

## Adding a New App

To add a new app to the platform:

### 1. Create App Directory Structure

```bash
mkdir -p apps/newapp/{config,models,api,components}
```

### 2. Create App Configuration

Create `apps/newapp/config/app.config.js`:
```javascript
export const newappConfig = {
  id: 'newapp',
  name: 'New App',
  version: '1.0.0',
  enabled: true,
  // ... other config
};
```

### 3. Register the App

In `lib/app-registry/index.js`, import and register:
```javascript
import { newappConfig } from '@/apps/newapp/config/app.config.js';
AppRegistry.register(newappConfig);
```

### 4. Create Models

Create Mongoose models in `apps/newapp/models/`.

### 5. Create API Routes

Create API routes in `apps/newapp/api/`.

### 6. Create Components

Create React components in `apps/newapp/components/`.

### 7. Initialize App Data

Add helper functions in `app-data-helpers.js` for managing app data:
```javascript
export function getNewappData(user) {
  return getUserAppData(user, 'newapp');
}

export function initializeNewappData(user, defaults = {}) {
  const data = { ...defaults };
  return setUserAppData(user, 'newapp', data);
}
```

## Migration from Monolith

The refactoring was done in 7 phases:

1. **Phase 0**: Preparation (git, backup, baseline)
2. **Phase 1**: Create app structure and registry
3. **Phase 2**: Extract models to apps/chat/models/
4. **Phase 3**: Extract API routes to apps/chat/api/
5. **Phase 4**: Extract components to apps/chat/components/
6. **Phase 5**: Add appData to User model, migrate data
7. **Phase 6**: Comprehensive testing and verification
8. **Phase 7**: Cleanup and documentation

All phases completed successfully with zero downtime and full backward compatibility.

## Key Benefits

### For Developers
- **Clear Structure**: Know exactly where to find code for each app
- **Independent Development**: Work on apps without affecting others
- **Consistent Patterns**: Follow established conventions for new apps
- **Easy Testing**: Test apps in isolation

### For Operations
- **Scalability**: Scale apps independently based on usage
- **Monitoring**: Track metrics per app
- **Deployment**: Deploy app updates independently
- **Rollback**: Revert single apps without affecting platform

### For Business
- **Faster Feature Development**: Add new apps quickly
- **Modular Pricing**: Charge per app or bundle
- **User Flexibility**: Enable/disable apps per user
- **Market Testing**: Launch new apps as experiments

## API Conventions

### Naming
- App APIs: `/api/[app-name]/[resource]`
- Admin APIs: `/api/admin/[app-name]/[resource]`
- Proxy routes: Keep original paths for compatibility

### Authentication
All APIs use the same authentication:
```javascript
import { authFetch } from '@/lib/client/auth';
const response = await authFetch('/api/chat/conversations');
```

### Error Handling
Consistent error responses:
```javascript
{
  error: 'Error message',
  code: 'ERROR_CODE',
  details: { ... }
}
```

## Performance Considerations

### Response Times
Current benchmarks (after refactor):
- API endpoints: 45ms average (excellent)
- Chat UI pages: 35-344ms (good)
- Database queries: Properly indexed

### Optimizations
- Database indexes on key fields (userId, email, etc.)
- Mongoose lean queries where applicable
- Component lazy loading
- API response caching (future)

## Security

### Per-App Permissions
```javascript
// Check if user can access app
const canAccess = user.role >= appConfig.permissions.minRole &&
                  appConfig.permissions.plans.includes(user.subscription.plan);
```

### Data Isolation
- App data stored in `user.appData[appId]`
- Apps cannot access other apps' data directly
- Shared data goes through centralized services

## Testing

### Test Scripts
- `test-app-registry.js` - Registry functionality
- `test-chat-models.js` - Model loading and validation
- `test-phase6-comprehensive.sh` - Full system tests
- `scripts/verify-database-integrity.js` - Database health

### Running Tests
```bash
# Test app registry
node test-app-registry.js

# Test chat models
node test-chat-models.js

# Comprehensive API tests
./test-phase6-comprehensive.sh

# Database integrity
node scripts/verify-database-integrity.js
```

## Rollback Procedures

If issues arise, see `scripts/rollback.sh` for emergency revert procedures.

The rollback script can:
1. Restore database from backup
2. Checkout previous git commit
3. Revert environment configuration
4. Verify system health

## Future Enhancements

1. **Separate Databases**: Migrate to one DB per app for true isolation
2. **App Marketplace**: Allow third-party apps
3. **Dynamic Loading**: Load app code on-demand
4. **Micro-frontends**: Separate frontend deployments per app
5. **Event Bus**: Inter-app communication via events
6. **GraphQL Gateway**: Unified API gateway for all apps

## Support

For questions about the architecture:
- Review `REFACTORING_PLAN.md` for detailed implementation steps
- Check `REFACTOR_CHECKLIST.md` for progress tracking
- See `DATABASE_STRATEGY.md` for database design decisions

---

**Last Updated**: 2025-11-22
**Version**: 1.0.0
**Status**: Refactor Complete ✅
