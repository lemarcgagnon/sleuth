// Check user data integrity - look for potential issues
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

async function checkIntegrity() {
  try {
    console.log('🔌 Connecting to MongoDB...\n');
    await mongoose.connect(uri, { dbName });

    const User = mongoose.connection.collection('users');
    const users = await User.find({}).toArray();

    console.log('🔍 CHECKING USER DATA INTEGRITY\n');
    console.log('='.repeat(100));

    let issuesFound = 0;

    users.forEach((user, index) => {
      const issues = [];

      // Check email
      if (!user.email) {
        issues.push('❌ Missing email');
      } else if (typeof user.email !== 'string') {
        issues.push(`❌ Email is ${typeof user.email}, not string`);
      } else if (user.email.length === 0) {
        issues.push('❌ Email is empty string');
      } else if (!/\S+@\S+\.\S+/.test(user.email)) {
        issues.push(`❌ Invalid email format: ${user.email}`);
      }

      // Check name
      if (!user.name) {
        issues.push('❌ Missing name');
      } else if (typeof user.name !== 'string') {
        issues.push(`❌ Name is ${typeof user.name}, not string`);
      }

      // Check emailVerified
      if (typeof user.emailVerified !== 'boolean') {
        issues.push(`⚠️  emailVerified is ${typeof user.emailVerified}, not boolean`);
      }

      // Check status
      if (!user.status) {
        issues.push('⚠️  Missing status');
      }

      // Check role
      if (!user.role) {
        issues.push('⚠️  Missing role');
      } else if (!['user', 'manager', 'admin'].includes(user.role)) {
        issues.push(`⚠️  Invalid role: ${user.role}`);
      }

      // Report if issues found
      if (issues.length > 0) {
        issuesFound++;
        console.log(`\n🔴 User ${index + 1}: ${user.name || 'NO NAME'} (${user.email || 'NO EMAIL'})`);
        console.log(`   ID: ${user._id}`);
        issues.forEach(issue => console.log(`   ${issue}`));
      }
    });

    if (issuesFound === 0) {
      console.log('\n✅ All users have valid data structure!\n');
    } else {
      console.log(`\n⚠️  Found ${issuesFound} users with data integrity issues\n`);
    }

    // List all users with their key properties
    console.log('\n📋 ALL USERS SUMMARY:');
    console.log('='.repeat(100));
    console.log('ID'.padEnd(25) + ' | ' + 'Email'.padEnd(35) + ' | ' + 'Name'.padEnd(20) + ' | ' + 'Role'.padEnd(8) + ' | ' + 'Status');
    console.log('-'.repeat(100));

    users.forEach(u => {
      const id = u._id.toString().padEnd(25);
      const email = (u.email || 'MISSING').padEnd(35);
      const name = (u.name || 'MISSING').padEnd(20);
      const role = (u.role || 'MISSING').padEnd(8);
      const status = u.status || 'MISSING';
      const verified = u.emailVerified ? '✓' : '✗';

      console.log(`${id} | ${email} | ${name} | ${role} | ${status} (${verified})`);
    });

    console.log('\n');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

checkIntegrity();
