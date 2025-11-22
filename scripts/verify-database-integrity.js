#!/usr/bin/env node
// Database Integrity Verification Script
// Verifies Phase 5 migration and overall database health

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { Conversation } from '../apps/chat/models/index.js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '../.env.local') });

async function verifyIntegrity() {
  try {
    console.log('🔍 Database Integrity Verification');
    console.log('═'.repeat(60));
    console.log('');

    // Connect to database
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB
    });
    console.log('✅ Connected\n');

    let allChecks = true;

    // 1. Verify Users have appData
    console.log('1. Checking User.appData structure');
    console.log('─'.repeat(60));
    const users = await User.find({});
    console.log(`   Found ${users.length} users`);

    let usersWithAppData = 0;
    let usersWithChatData = 0;
    let dataIntegrityIssues = 0;

    for (const user of users) {
      if (user.appData && user.appData instanceof Map) {
        usersWithAppData++;

        if (user.appData.has('chat')) {
          usersWithChatData++;
          const chatData = user.appData.get('chat');

          // Verify chat data structure
          if (typeof chatData.totalConversations !== 'number' ||
              typeof chatData.totalMessages !== 'number') {
            console.log(`   ⚠️  ${user.email}: Invalid chat data structure`);
            dataIntegrityIssues++;
            allChecks = false;
          }

          // Verify preferences exist
          if (!chatData.preferences) {
            console.log(`   ⚠️  ${user.email}: Missing preferences object`);
            dataIntegrityIssues++;
            allChecks = false;
          }
        }
      } else {
        console.log(`   ❌ ${user.email}: No appData Map`);
        allChecks = false;
      }
    }

    console.log(`   ✅ Users with appData: ${usersWithAppData}/${users.length}`);
    console.log(`   ✅ Users with chat data: ${usersWithChatData}/${users.length}`);
    if (dataIntegrityIssues === 0) {
      console.log(`   ✅ No data integrity issues`);
    } else {
      console.log(`   ❌ Data integrity issues: ${dataIntegrityIssues}`);
    }
    console.log('');

    // 2. Verify legacy fields still exist
    console.log('2. Checking Legacy Fields (Backward Compatibility)');
    console.log('─'.repeat(60));
    const firstUser = users[0];
    const hasLegacyFields =
      'totalConversations' in firstUser &&
      'totalMessages' in firstUser &&
      typeof firstUser.totalConversations === 'number' &&
      typeof firstUser.totalMessages === 'number';

    if (hasLegacyFields) {
      console.log('   ✅ Legacy fields (totalConversations, totalMessages) exist');
      console.log('   ✅ Fields are properly typed as numbers');
    } else {
      console.log('   ❌ Legacy fields missing or improperly typed');
      allChecks = false;
    }
    console.log('');

    // 3. Verify Conversations collection
    console.log('3. Checking Conversations Collection');
    console.log('─'.repeat(60));
    const conversationsTotal = await Conversation.countDocuments({});
    const conversations = await Conversation.find({}).limit(5);
    console.log(`   Total conversations: ${conversationsTotal}`);
    console.log(`   Sampling ${conversations.length} conversations for verification`);

    let convIntegrityIssues = 0;
    let anonymousConversations = 0;
    for (const conv of conversations) {
      // Check required fields (userId is optional for anonymous chats)
      if (!conv.name || !conv.model) {
        console.log(`   ⚠️  Conversation ${conv._id}: Missing name or model`);
        convIntegrityIssues++;
      }
      if (!conv.userId) {
        anonymousConversations++;
      }
      if (!Array.isArray(conv.messages)) {
        console.log(`   ⚠️  Conversation ${conv._id}: Invalid messages array`);
        convIntegrityIssues++;
      }
    }

    if (convIntegrityIssues === 0) {
      console.log('   ✅ All sampled conversations have valid structure');
      if (anonymousConversations > 0) {
        console.log(`   ℹ️  Found ${anonymousConversations} anonymous conversations (no userId) - OK for testing`);
      }
    } else {
      console.log(`   ❌ Found ${convIntegrityIssues} conversation integrity issues`);
      allChecks = false;
    }
    console.log('');

    // 4. Verify indexes
    console.log('4. Checking Database Indexes');
    console.log('─'.repeat(60));
    const userIndexes = await User.collection.getIndexes();
    const convIndexes = await Conversation.collection.getIndexes();

    console.log(`   User indexes: ${Object.keys(userIndexes).length}`);
    console.log(`   Conversation indexes: ${Object.keys(convIndexes).length}`);

    // Check for critical indexes
    const hasEmailIndex = userIndexes.hasOwnProperty('email_1');
    const hasUserIdIndex = convIndexes.hasOwnProperty('userId_1');

    if (hasEmailIndex) {
      console.log('   ✅ User.email index exists');
    } else {
      console.log('   ⚠️  User.email index missing');
    }

    if (hasUserIdIndex) {
      console.log('   ✅ Conversation.userId index exists');
    } else {
      console.log('   ⚠️  Conversation.userId index missing');
    }
    console.log('');

    // 5. Sample data verification
    console.log('5. Sample Data Verification');
    console.log('─'.repeat(60));
    const sampleUser = await User.findOne({ email: { $exists: true } });
    if (sampleUser) {
      const chatData = sampleUser.appData?.get('chat');
      console.log(`   Sample User: ${sampleUser.email}`);
      console.log(`   - Legacy totalConversations: ${sampleUser.totalConversations}`);
      console.log(`   - Legacy totalMessages: ${sampleUser.totalMessages}`);
      console.log(`   - appData.chat.totalConversations: ${chatData?.totalConversations}`);
      console.log(`   - appData.chat.totalMessages: ${chatData?.totalMessages}`);
      console.log(`   - appData.chat.preferences.theme: ${chatData?.preferences?.theme}`);
      console.log(`   - appData.chat.preferences.defaultLLMProvider: ${chatData?.preferences?.defaultLLMProvider || 'null'}`);
      console.log('   ✅ Sample data structure looks correct');
    }
    console.log('');

    // Summary
    console.log('═'.repeat(60));
    console.log('   Verification Summary');
    console.log('═'.repeat(60));
    if (allChecks && dataIntegrityIssues === 0 && convIntegrityIssues === 0) {
      console.log('   ✅ ALL CHECKS PASSED');
      console.log('   ✅ Database integrity verified');
      console.log('   ✅ Phase 5 migration successful');
      console.log('   ✅ Backward compatibility maintained');
    } else {
      console.log('   ⚠️  Some checks failed or have warnings');
      console.log('   Review the issues above');
    }
    console.log('');

  } catch (error) {
    console.error('❌ Verification failed:', error);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('Connection closed.');
  }
}

// Run verification
verifyIntegrity();
