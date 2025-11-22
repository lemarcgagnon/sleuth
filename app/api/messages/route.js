// PROXY ROUTE: This routes to the chat app implementation
// Original: app/api/messages/route.js
// Now proxies to: apps/chat/api/messages/route.js

// Import all exports from the chat app API
import * as chatMessagesAPI from '@/apps/chat/api/messages/route.js';

// Re-export all HTTP methods
export const GET = chatMessagesAPI.GET;
export const POST = chatMessagesAPI.POST;
export const DELETE = chatMessagesAPI.DELETE;
