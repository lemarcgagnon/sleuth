// PROXY ROUTE: This routes to the chat app implementation
// Original: app/api/chat/route.js
// Now proxies to: apps/chat/api/chat/route.js

// Import all exports from the chat app API
import * as chatAPI from '@/apps/chat/api/chat/route.js';

// Re-export all HTTP methods
export const POST = chatAPI.POST;
