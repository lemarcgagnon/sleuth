// PROXY ROUTE: This routes to the chat app implementation
// Original: app/api/conversations/[id]/route.js
// Now proxies to: apps/chat/api/conversations/[id]/route.js

// Import all exports from the chat app API
import * as chatConversationByIdAPI from '@/apps/chat/api/conversations/[id]/route.js';

// Re-export all HTTP methods
export const GET = chatConversationByIdAPI.GET;
export const PUT = chatConversationByIdAPI.PUT;
export const DELETE = chatConversationByIdAPI.DELETE;
