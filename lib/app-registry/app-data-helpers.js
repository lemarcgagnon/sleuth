// App Data Helper Functions
// Utilities for managing app-specific data in User.appData

/**
 * Get app data for a user
 * @param {Object} user - User document
 * @param {string} appId - App identifier (e.g., 'chat', 'teaching', 'video')
 * @returns {Object|null} App data or null if not found
 */
export function getUserAppData(user, appId) {
  if (!user.appData) return null;
  return user.appData.get(appId) || null;
}

/**
 * Set app data for a user
 * @param {Object} user - User document
 * @param {string} appId - App identifier
 * @param {Object} data - App data to store
 * @returns {Object} Updated user document
 */
export function setUserAppData(user, appId, data) {
  if (!user.appData) {
    user.appData = new Map();
  }
  user.appData.set(appId, data);
  return user;
}

/**
 * Update app data (merge with existing)
 * @param {Object} user - User document
 * @param {string} appId - App identifier
 * @param {Object} updates - Partial updates to merge
 * @returns {Object} Updated user document
 */
export function updateUserAppData(user, appId, updates) {
  const currentData = getUserAppData(user, appId) || {};
  const newData = { ...currentData, ...updates };
  setUserAppData(user, appId, newData);
  return user;
}

/**
 * Delete app data for a user
 * @param {Object} user - User document
 * @param {string} appId - App identifier
 * @returns {Object} Updated user document
 */
export function deleteUserAppData(user, appId) {
  if (user.appData && user.appData.has(appId)) {
    user.appData.delete(appId);
  }
  return user;
}

/**
 * Check if user has app data
 * @param {Object} user - User document
 * @param {string} appId - App identifier
 * @returns {boolean} True if app data exists
 */
export function hasUserAppData(user, appId) {
  return user.appData && user.appData.has(appId);
}

// ============================================
// Chat-specific helper functions (convenience)
// ============================================

/**
 * Get chat data for a user
 * @param {Object} user - User document
 * @returns {Object|null} Chat data or null
 */
export function getChatData(user) {
  return getUserAppData(user, 'chat');
}

/**
 * Set chat data for a user
 * @param {Object} user - User document
 * @param {Object} data - Chat data
 * @returns {Object} Updated user document
 */
export function setChatData(user, data) {
  return setUserAppData(user, 'chat', data);
}

/**
 * Update chat data (merge)
 * @param {Object} user - User document
 * @param {Object} updates - Partial updates
 * @returns {Object} Updated user document
 */
export function updateChatData(user, updates) {
  return updateUserAppData(user, 'chat', updates);
}

/**
 * Increment a chat counter
 * @param {Object} user - User document
 * @param {string} field - Field name (e.g., 'totalConversations', 'totalMessages')
 * @param {number} amount - Amount to increment (default: 1)
 * @returns {Object} Updated user document
 */
export function incrementChatCounter(user, field, amount = 1) {
  const chatData = getChatData(user) || {};
  chatData[field] = (chatData[field] || 0) + amount;
  setChatData(user, chatData);
  return user;
}

/**
 * Get chat preferences
 * @param {Object} user - User document
 * @returns {Object} Chat preferences
 */
export function getChatPreferences(user) {
  const chatData = getChatData(user);
  return chatData?.preferences || {};
}

/**
 * Update chat preferences
 * @param {Object} user - User document
 * @param {Object} preferences - Preferences to update
 * @returns {Object} Updated user document
 */
export function updateChatPreferences(user, preferences) {
  const chatData = getChatData(user) || {};
  chatData.preferences = {
    ...(chatData.preferences || {}),
    ...preferences
  };
  setChatData(user, chatData);
  return user;
}

/**
 * Initialize chat data for a new user
 * @param {Object} user - User document
 * @param {Object} defaults - Default values
 * @returns {Object} Updated user document
 */
export function initializeChatData(user, defaults = {}) {
  const chatData = {
    totalConversations: 0,
    totalMessages: 0,
    preferences: {
      defaultLLMProvider: 'grok',
      theme: 'light',
      ...defaults.preferences
    },
    ...defaults
  };
  return setChatData(user, chatData);
}

/**
 * Migrate legacy chat data from User fields to appData
 * @param {Object} user - User document
 * @returns {Object} Updated user document
 */
export function migrateLegacyChatData(user) {
  // Only migrate if not already migrated
  if (hasUserAppData(user, 'chat')) {
    return user;
  }

  const chatData = {
    totalConversations: user.totalConversations || 0,
    totalMessages: user.totalMessages || 0,
    preferences: {
      defaultLLMProvider: user.preferences?.defaultLLMProvider || null,
      theme: user.preferences?.theme || 'light'
    }
  };

  setChatData(user, chatData);
  return user;
}
