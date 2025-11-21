// App Registry System
// Manages registration, initialization, and lifecycle of all apps in the platform

export class AppRegistry {
  constructor() {
    this.apps = new Map();
    this.initialized = false;
  }

  /**
   * Register an app
   * @param {Object} appConfig - App configuration object
   * @throws {Error} If app config is invalid or app already registered
   */
  register(appConfig) {
    console.log(`[AppRegistry] Registering app: ${appConfig.id}`);

    // Validate config
    if (!appConfig.id || !appConfig.name) {
      throw new Error('App config must have id and name');
    }

    // Check for duplicates
    if (this.apps.has(appConfig.id)) {
      throw new Error(`App ${appConfig.id} already registered`);
    }

    // Store app
    this.apps.set(appConfig.id, {
      ...appConfig,
      registeredAt: new Date()
    });

    console.log(`[AppRegistry] ✅ App ${appConfig.id} registered successfully`);
  }

  /**
   * Get an app by ID
   * @param {string} appId - App identifier
   * @returns {Object|undefined} App configuration
   */
  getApp(appId) {
    return this.apps.get(appId);
  }

  /**
   * Get all registered apps
   * @returns {Array} Array of all app configurations
   */
  getAllApps() {
    return Array.from(this.apps.values());
  }

  /**
   * Get enabled apps
   * @returns {Array} Array of enabled app configurations
   */
  getEnabledApps() {
    return this.getAllApps().filter(app => app.enabled);
  }

  /**
   * Check if app is registered
   * @param {string} appId - App identifier
   * @returns {boolean} True if app is registered
   */
  isRegistered(appId) {
    return this.apps.has(appId);
  }

  /**
   * Check if app is enabled
   * @param {string} appId - App identifier
   * @returns {boolean} True if app is enabled
   */
  isEnabled(appId) {
    const app = this.getApp(appId);
    return app?.enabled ?? false;
  }

  /**
   * Get app routes
   * @param {string} appId - App identifier
   * @returns {Object} App routes configuration
   */
  getAppRoutes(appId) {
    const app = this.getApp(appId);
    return app?.routes ?? {};
  }

  /**
   * Get app API endpoints
   * @param {string} appId - App identifier
   * @returns {Object} App API configuration
   */
  getAppAPI(appId) {
    const app = this.getApp(appId);
    return app?.api ?? {};
  }

  /**
   * Get app permissions
   * @param {string} appId - App identifier
   * @returns {Array} App permissions
   */
  getAppPermissions(appId) {
    const app = this.getApp(appId);
    return app?.permissions ?? [];
  }

  /**
   * Initialize all apps
   * Loads and registers all available apps
   */
  async initialize() {
    if (this.initialized) {
      console.log('[AppRegistry] Already initialized');
      return;
    }

    console.log('[AppRegistry] Initializing all apps...');

    // Import and register chat app
    try {
      const { default: chatAppConfig } = await import('../../apps/chat/config/app.config.js');
      this.register(chatAppConfig);
    } catch (error) {
      console.error('[AppRegistry] Failed to load chat app:', error);
    }

    // Future: Load other apps dynamically
    // const fs = require('fs');
    // const appDirs = fs.readdirSync('./apps');
    // for (const dir of appDirs) {
    //   try {
    //     const config = await import(`../../apps/${dir}/config/app.config.js`);
    //     this.register(config.default);
    //   } catch (error) {
    //     console.error(`[AppRegistry] Failed to load ${dir} app:`, error);
    //   }
    // }

    this.initialized = true;
    console.log(`[AppRegistry] ✅ Initialized ${this.apps.size} apps`);
  }

  /**
   * Get registry statistics
   * @returns {Object} Registry statistics
   */
  getStats() {
    return {
      totalApps: this.apps.size,
      enabledApps: this.getEnabledApps().length,
      disabledApps: this.getAllApps().filter(app => !app.enabled).length,
      initialized: this.initialized
    };
  }
}

// Singleton instance
let registryInstance = null;

/**
 * Get the singleton App Registry instance
 * @returns {AppRegistry} The app registry instance
 */
export function getAppRegistry() {
  if (!registryInstance) {
    registryInstance = new AppRegistry();
  }
  return registryInstance;
}

export default getAppRegistry;
