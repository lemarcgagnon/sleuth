// PROXY ROUTE: This routes to the chat app implementation
// Original: app/api/conversations/route.js
// Now proxies to: apps/chat/api/conversations/route.js

// Import all exports from the chat app API
import * as chatConversationsAPI from '@/apps/chat/api/conversations/route.js';

// Re-export all HTTP methods
export const GET = chatConversationsAPI.GET;
export const POST = chatConversationsAPI.POST;
