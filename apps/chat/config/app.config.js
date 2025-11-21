// Chat App Configuration
// Defines metadata, routes, permissions, and billing for the chat application

export const chatAppConfig = {
  // App Identity
  id: 'chat',
  name: 'AI Chat Assistant',
  version: '1.0.0',
  description: 'Chat with AI-powered assistants',
  icon: '💬',
  color: '#667eea',

  // App Status
  enabled: true,
  beta: false,

  // Developer Info
  author: 'TestCRUD Platform',
  homepage: 'https://testcrud.com/chat',

  // User Data Fields (what this app stores in User.appData.chat)
  userFields: {
    totalConversations: { type: 'number', default: 0 },
    totalMessages: { type: 'number', default: 0 },
    preferences: {
      defaultLLMProvider: { type: 'string', default: 'grok' },
      theme: { type: 'string', default: 'light' },
      contextLength: { type: 'number', default: 4000 }
    }
  },

  // Routes this app provides
  routes: {
    user: '/chat',
    admin: '/admin/chat'
  },

  // API endpoints
  api: {
    prefix: '/api/chat',
    endpoints: {
      conversations: '/api/conversations',
      messages: '/api/messages',
      chat: '/api/chat'
    }
  },

  // Permissions
  permissions: [
    'chat.use',
    'chat.create',
    'chat.admin'
  ],

  // Database collections
  collections: [
    'conversations',
    'messages'
  ],

  // Billing & Usage
  billing: {
    enabled: true,
    metered: true,
    metrics: ['messages', 'tokens'],
    limits: {
      free: {
        conversations: 10,
        messages: 100,
        tokensPerMonth: 10000
      },
      starter: {
        conversations: 100,
        messages: 1000,
        tokensPerMonth: 100000
      },
      pro: {
        conversations: 1000,
        messages: 10000,
        tokensPerMonth: 1000000
      },
      enterprise: {
        conversations: -1, // unlimited
        messages: -1,
        tokensPerMonth: -1
      }
    }
  },

  // Dependencies
  dependencies: {
    llmProviders: ['grok', 'openai', 'anthropic'],
    coreServices: ['auth', 'billing', 'usage']
  },

  // Lifecycle hooks
  hooks: {
    onInstall: './lib/hooks/onInstall.js',
    onUninstall: './lib/hooks/onUninstall.js',
    onUserCreated: './lib/hooks/onUserCreated.js',
    onUserDeleted: './lib/hooks/onUserDeleted.js'
  }
};

export default chatAppConfig;
