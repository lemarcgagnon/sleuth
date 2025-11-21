// Fix bad user data - specifically the jobTitle containing email
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

async function fixBadData() {
  try {
    console.log('🔌 Connecting to MongoDB...\n');
    await mongoose.connect(uri, { dbName });

    const User = mongoose.connection.collection('users');

    // Find user with email in jobTitle
    console.log('🔍 Looking for data issues...\n');

    const problematicUser = await User.findOne({
      email: 'info@scierie.ca'
    });

    if (!problematicUser) {
      console.log('❌ User info@scierie.ca not found');
      return;
    }

    console.log('📋 CURRENT USER DATA:');
    console.log('=' .repeat(80));
    console.log('Name:', problematicUser.name);
    console.log('Email:', problematicUser.email);
    console.log('Job Title:', problematicUser.jobTitle, '← CONTAINS EMAIL!');
    console.log('Email Verified:', problematicUser.emailVerified, '← FALSE!');
    console.log('Status:', problematicUser.status);
    console.log('');

    // Ask for confirmation
    console.log('🔧 PROPOSED FIXES:');
    console.log('=' .repeat(80));
    console.log('1. Change jobTitle from "user2@test.com" to "Customer"');
    console.log('2. Set emailVerified to true (optional)');
    console.log('');

    // Option 1: Fix jobTitle only
    console.log('Option A: Fix jobTitle only (keeps emailVerified: false)');
    console.log('Option B: Fix jobTitle AND verify email');
    console.log('Option C: Cancel (no changes)');
    console.log('');
    console.log('💡 Recommendation: Choose option to run manually:');
    console.log('');

    // Show commands
    console.log('TO FIX JOBTITLE ONLY:');
    console.log('node -e "' + "require('dotenv').config({path:'.env.local'});const m=require('mongoose');m.connect(process.env.MONGODB_URI,{dbName:process.env.MONGODB_DB}).then(async()=>{const r=await m.connection.collection('users').updateOne({email:'info@scierie.ca'},{\$set:{jobTitle:'Customer'}});console.log('Updated:',r.modifiedCount);process.exit();})" + '"');
    console.log('');

    console.log('TO FIX JOBTITLE AND VERIFY EMAIL:');
    console.log('node -e "' + "require('dotenv').config({path:'.env.local'});const m=require('mongoose');m.connect(process.env.MONGODB_URI,{dbName:process.env.MONGODB_DB}).then(async()=>{const r=await m.connection.collection('users').updateOne({email:'info@scierie.ca'},{\$set:{jobTitle:'Customer',emailVerified:true}});console.log('Updated:',r.modifiedCount);process.exit();})" + '"');
    console.log('');

    // For safety, let's not auto-update, just show the data
    console.log('⚠️  NO AUTOMATIC CHANGES MADE');
    console.log('Review the data above and run the appropriate command if you want to fix it.');
    console.log('');

    // Also check for any other users with emails in non-email fields
    console.log('🔍 Checking ALL users for data issues...\n');

    const allUsers = await User.find({}).toArray();
    let issuesFound = 0;

    allUsers.forEach(user => {
      const issues = [];

      // Check if jobTitle contains email
      if (user.jobTitle && /\S+@\S+\.\S+/.test(user.jobTitle)) {
        issues.push(`Job title contains email: "${user.jobTitle}"`);
      }

      // Check if name contains email
      if (user.name && /\S+@\S+\.\S+/.test(user.name)) {
        issues.push(`Name contains email: "${user.name}"`);
      }

      // Check if firstName contains email
      if (user.firstName && /\S+@\S+\.\S+/.test(user.firstName)) {
        issues.push(`First name contains email: "${user.firstName}"`);
      }

      // Check if lastName contains email
      if (user.lastName && /\S+@\S+\.\S+/.test(user.lastName)) {
        issues.push(`Last name contains email: "${user.lastName}"`);
      }

      if (issues.length > 0) {
        issuesFound++;
        console.log(`⚠️  ${user.name} (${user.email}):`);
        issues.forEach(issue => console.log(`   - ${issue}`));
        console.log('');
      }
    });

    if (issuesFound === 0) {
      console.log('✅ No data integrity issues found in other users');
    } else {
      console.log(`Found ${issuesFound} users with data issues`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

fixBadData();
