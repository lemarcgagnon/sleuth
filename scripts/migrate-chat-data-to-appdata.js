#!/usr/bin/env node
// Migration Script: Move chat data to User.appData
// This script migrates legacy chat fields to the new appData structure

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { migrateLegacyChatData, hasUserAppData } from '../lib/app-registry/app-data-helpers.js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '../.env.local') });

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');

async function migrateData() {
  try {
    console.log('🔄 Starting chat data migration...\n');

    if (isDryRun) {
      console.log('⚠️  DRY RUN MODE - No changes will be saved\n');
    }

    // Connect to database
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB
    });
    console.log('✅ Connected to database\n');

    // Find all users
    const users = await User.find({});
    console.log(`Found ${users.length} users to process\n`);

    let migrated = 0;
    let skipped = 0;
    let errors = 0;

    // Process each user
    for (const user of users) {
      try {
        // Check if already migrated
        if (hasUserAppData(user, 'chat')) {
          console.log(`⏭️  ${user.email} - Already migrated`);
          skipped++;
          continue;
        }

        // Show what will be migrated
        console.log(`\n📝 ${user.email}:`);
        console.log(`   totalConversations: ${user.totalConversations || 0}`);
        console.log(`   totalMessages: ${user.totalMessages || 0}`);
        console.log(`   defaultLLMProvider: ${user.preferences?.defaultLLMProvider || 'null'}`);
        console.log(`   theme: ${user.preferences?.theme || 'light'}`);

        // Migrate the data
        migrateLegacyChatData(user);

        // Display new structure
        const chatData = user.appData.get('chat');
        console.log(`   → appData.chat:`);
        console.log(`      totalConversations: ${chatData.totalConversations}`);
        console.log(`      totalMessages: ${chatData.totalMessages}`);
        console.log(`      preferences.defaultLLMProvider: ${chatData.preferences.defaultLLMProvider || 'null'}`);
        console.log(`      preferences.theme: ${chatData.preferences.theme}`);

        // Save if not dry run
        if (!isDryRun) {
          await user.save();
          console.log(`   ✅ Migrated and saved`);
        } else {
          console.log(`   ✅ Would be migrated (dry-run)`);
        }

        migrated++;

      } catch (error) {
        console.error(`   ❌ Error migrating ${user.email}:`, error.message);
        errors++;
      }
    }

    // Summary
    console.log(`\n${'='.repeat(60)}`);
    console.log('📊 Migration Summary:');
    console.log(`${'='.repeat(60)}`);
    console.log(`   Total users:     ${users.length}`);
    console.log(`   Migrated:        ${migrated}`);
    console.log(`   Already done:    ${skipped}`);
    console.log(`   Errors:          ${errors}`);
    console.log(`   Mode:            ${isDryRun ? 'DRY RUN' : 'LIVE'}`);
    console.log(`${'='.repeat(60)}\n`);

    if (isDryRun) {
      console.log('ℹ️  This was a dry run. Run without --dry-run to apply changes.\n');
    } else {
      console.log('✅ Migration complete!\n');
    }

    // Verify migration
    if (!isDryRun && migrated > 0) {
      console.log('🔍 Verifying migration...');
      const verifyUsers = await User.find({}).limit(3);
      for (const user of verifyUsers) {
        const hasChatData = hasUserAppData(user, 'chat');
        const chatData = user.appData?.get('chat');
        console.log(`   ${user.email}:`);
        console.log(`      Has appData.chat: ${hasChatData ? '✅' : '❌'}`);
        if (hasChatData) {
          console.log(`      totalConversations: ${chatData.totalConversations}`);
          console.log(`      totalMessages: ${chatData.totalMessages}`);
        }
      }
      console.log('✅ Verification complete\n');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('Connection closed.');
  }
}

// Run migration
console.log('════════════════════════════════════════════════════');
console.log('   Chat Data Migration to appData');
console.log('════════════════════════════════════════════════════\n');

migrateData();
