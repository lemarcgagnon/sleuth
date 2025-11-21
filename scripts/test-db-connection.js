// Test database connection and get a sample user
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

async function testConnection() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    console.log('URI:', uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@'));
    console.log('DB Name:', dbName);

    await mongoose.connect(uri, { dbName });
    console.log('✅ Connected to MongoDB successfully!\n');

    // Get all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('📁 Collections:', collections.map(c => c.name).join(', '));

    // Check users collection
    const User = mongoose.connection.collection('users');
    const userCount = await User.countDocuments();
    console.log(`\n👥 Total users: ${userCount}`);

    if (userCount > 0) {
      // Get first 3 users
      const users = await User.find({}).limit(3).toArray();
      console.log('\n📋 Sample users:');
      users.forEach(user => {
        console.log(`  - ${user.name} (${user.email}) [${user.role}] - ID: ${user._id}`);
      });

      // Get a specific test user
      const testUser = users[0];
      console.log('\n🎯 Test user for API testing:');
      console.log(`  ID: ${testUser._id}`);
      console.log(`  Name: ${testUser.name}`);
      console.log(`  Email: ${testUser.email}`);
      console.log(`  Role: ${testUser.role}`);
      console.log(`  Status: ${testUser.status}`);

      return testUser._id.toString();
    } else {
      console.log('⚠️  No users found in database!');
      return null;
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    return null;
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Connection closed');
  }
}

testConnection();
