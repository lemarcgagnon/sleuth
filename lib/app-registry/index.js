// App Registry Module
// Central export point for app registry functionality

export { AppRegistry, getAppRegistry } from './AppRegistry.js';

// Re-export for convenience
import { getAppRegistry } from './AppRegistry.js';

/**
 * Get app configuration by ID
 * @param {string} appId - App identifier
 * @returns {Object|undefined} App configuration
 */
export function getAppConfig(appId) {
  const registry = getAppRegistry();
  return registry.getApp(appId);
}

/**
 * Check if app is enabled
 * @param {string} appId - App identifier
 * @returns {boolean} True if app is enabled
 */
export function isAppEnabled(appId) {
  const registry = getAppRegistry();
  return registry.isEnabled(appId);
}

/**
 * Get app routes
 * @param {string} appId - App identifier
 * @returns {Object} App routes configuration
 */
export function getAppRoutes(appId) {
  const registry = getAppRegistry();
  return registry.getAppRoutes(appId);
}

/**
 * Get app API configuration
 * @param {string} appId - App identifier
 * @returns {Object} App API configuration
 */
export function getAppAPI(appId) {
  const registry = getAppRegistry();
  return registry.getAppAPI(appId);
}

/**
 * Get app permissions
 * @param {string} appId - App identifier
 * @returns {Array} App permissions
 */
export function getAppPermissions(appId) {
  const registry = getAppRegistry();
  return registry.getAppPermissions(appId);
}

/**
 * Get all registered apps
 * @returns {Array} Array of all app configurations
 */
export function getAllApps() {
  const registry = getAppRegistry();
  return registry.getAllApps();
}

/**
 * Get all enabled apps
 * @returns {Array} Array of enabled app configurations
 */
export function getEnabledApps() {
  const registry = getAppRegistry();
  return registry.getEnabledApps();
}

/**
 * Initialize the app registry
 * @returns {Promise<void>}
 */
export async function initializeAppRegistry() {
  const registry = getAppRegistry();
  await registry.initialize();
}

/**
 * Get registry statistics
 * @returns {Object} Registry statistics
 */
export function getRegistryStats() {
  const registry = getAppRegistry();
  return registry.getStats();
}
