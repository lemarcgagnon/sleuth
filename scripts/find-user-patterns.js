// Analyze users to find patterns related to email verification
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

async function analyzeUsers() {
  try {
    console.log('🔌 Connecting to MongoDB...\n');
    await mongoose.connect(uri, { dbName });

    const User = mongoose.connection.collection('users');

    // Get all users with key fields
    const users = await User.find({}).toArray();

    console.log('📊 ANALYZING ALL USERS\n');
    console.log('=' .repeat(100));

    // Group by emailVerified status
    const verified = users.filter(u => u.emailVerified === true);
    const unverified = users.filter(u => u.emailVerified !== true);

    console.log(`\n✅ VERIFIED USERS (${verified.length}):`);
    console.log('-'.repeat(100));
    verified.forEach(u => {
      console.log(`  ${u._id} | ${u.email.padEnd(30)} | ${u.name.padEnd(20)} | role: ${u.role.padEnd(10)} | status: ${u.status}`);
    });

    console.log(`\n❌ UNVERIFIED USERS (${unverified.length}):`);
    console.log('-'.repeat(100));
    unverified.forEach(u => {
      console.log(`  ${u._id} | ${u.email.padEnd(30)} | ${u.name.padEnd(20)} | role: ${u.role.padEnd(10)} | status: ${u.status}`);
    });

    // Group by status
    console.log('\n\n📊 USERS BY STATUS:');
    console.log('=' .repeat(100));
    const statusGroups = users.reduce((acc, u) => {
      acc[u.status] = acc[u.status] || [];
      acc[u.status].push(u);
      return acc;
    }, {});

    Object.entries(statusGroups).forEach(([status, users]) => {
      console.log(`\n${status.toUpperCase()} (${users.length}):`);
      users.forEach(u => {
        const verifiedIcon = u.emailVerified ? '✓' : '✗';
        console.log(`  ${verifiedIcon} ${u._id} | ${u.email.padEnd(30)} | ${u.name.padEnd(20)} | ${u.role}`);
      });
    });

    // Detailed comparison
    console.log('\n\n🔍 DETAILED USER COMPARISON:');
    console.log('=' .repeat(100));

    users.slice(0, 5).forEach(u => {
      console.log(`\nUser: ${u.name} (${u.email})`);
      console.log(`  ID: ${u._id}`);
      console.log(`  Email Verified: ${u.emailVerified}`);
      console.log(`  Status: ${u.status}`);
      console.log(`  Role: ${u.role}`);
      console.log(`  Company: ${u.company_id || 'None'}`);
      console.log(`  Department: ${u.departmentId || 'None'}`);
      console.log(`  Created: ${u.createdAt}`);
      console.log(`  Updated: ${u.updatedAt}`);
      console.log(`  Email Verification Token: ${u.emailVerificationToken ? 'EXISTS' : 'None'}`);
      console.log(`  Verification Token Expires: ${u.emailVerificationExpires || 'None'}`);
    });

    // Look for problematic patterns
    console.log('\n\n⚠️  POTENTIAL ISSUES:');
    console.log('=' .repeat(100));

    const unverifiedActive = users.filter(u => !u.emailVerified && u.status === 'active');
    if (unverifiedActive.length > 0) {
      console.log(`\n❗ ${unverifiedActive.length} ACTIVE users with UNVERIFIED email:`);
      unverifiedActive.forEach(u => {
        console.log(`  - ${u.name} (${u.email}) - ID: ${u._id}`);
      });
    }

    const missingEmail = users.filter(u => !u.email);
    if (missingEmail.length > 0) {
      console.log(`\n❗ ${missingEmail.length} users with MISSING email:`);
      missingEmail.forEach(u => {
        console.log(`  - ${u.name} - ID: ${u._id}`);
      });
    }

    console.log('\n\n📋 RECOMMENDATION:');
    console.log('=' .repeat(100));
    console.log('Try updating these users and note which ones fail:\n');

    console.log('✅ SHOULD WORK (verified email):');
    verified.slice(0, 2).forEach(u => {
      console.log(`  ${u._id} - ${u.name} (${u.email})`);
    });

    console.log('\n❌ MIGHT FAIL (unverified email):');
    unverified.slice(0, 2).forEach(u => {
      console.log(`  ${u._id} - ${u.name} (${u.email})`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

analyzeUsers();
