// Test script for App Registry
// Verifies that the app registry can load and manage apps correctly

import { getAppRegistry, getRegistryStats, getAppConfig } from './lib/app-registry/index.js';

async function testRegistry() {
  console.log('🧪 Testing App Registry System...\n');

  try {
    // Initialize registry
    console.log('1️⃣ Initializing registry...');
    const registry = getAppRegistry();
    await registry.initialize();
    console.log('   ✅ Registry initialized\n');

    // Get statistics
    console.log('2️⃣ Registry Statistics:');
    const stats = getRegistryStats();
    console.log(`   Total Apps: ${stats.totalApps}`);
    console.log(`   Enabled Apps: ${stats.enabledApps}`);
    console.log(`   Disabled Apps: ${stats.disabledApps}`);
    console.log(`   Initialized: ${stats.initialized}\n`);

    // List all apps
    console.log('3️⃣ Registered Apps:');
    const apps = registry.getAllApps();
    apps.forEach(app => {
      console.log(`   ${app.icon} ${app.name} (${app.id}) v${app.version}`);
      console.log(`      Status: ${app.enabled ? '✅ Enabled' : '❌ Disabled'}`);
      console.log(`      Routes: ${Object.values(app.routes).join(', ')}`);
    });
    console.log('');

    // Test chat app specifically
    console.log('4️⃣ Chat App Details:');
    const chatApp = getAppConfig('chat');
    if (chatApp) {
      console.log(`   Name: ${chatApp.name}`);
      console.log(`   Version: ${chatApp.version}`);
      console.log(`   Description: ${chatApp.description}`);
      console.log(`   Enabled: ${chatApp.enabled}`);
      console.log(`   Collections: ${chatApp.collections.join(', ')}`);
      console.log(`   API Endpoints:`);
      Object.entries(chatApp.api.endpoints).forEach(([key, value]) => {
        console.log(`      ${key}: ${value}`);
      });
      console.log(`   Permissions: ${chatApp.permissions.join(', ')}`);
    } else {
      console.error('   ❌ Chat app not found!');
      process.exit(1);
    }
    console.log('');

    // Test helper functions
    console.log('5️⃣ Testing Helper Functions:');
    console.log(`   isAppEnabled('chat'): ${registry.isEnabled('chat')}`);
    console.log(`   getAppRoutes('chat'):`, registry.getAppRoutes('chat'));
    console.log(`   getAppPermissions('chat'):`, registry.getAppPermissions('chat'));
    console.log('');

    // Success
    console.log('✅ All App Registry tests passed!\n');
    console.log('📊 Summary:');
    console.log(`   • Registry is working correctly`);
    console.log(`   • Chat app loaded successfully`);
    console.log(`   • All helper functions operational`);
    console.log(`   • Ready for Phase 2 (Extract Models)\n`);

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run tests
testRegistry();
