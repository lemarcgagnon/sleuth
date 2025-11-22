// Backup database before refactoring
require('dotenv').config({ path: '.env.local' });
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

async function backupDatabase() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupDir = path.join(__dirname, '..', 'backups');
  const backupFile = path.join(backupDir, `backup-${timestamp}.json`);

  console.log('🔄 Starting database backup...\n');
  console.log('Timestamp:', timestamp);
  console.log('Backup directory:', backupDir);
  console.log('');

  // Create backups directory if it doesn't exist
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
    console.log('✅ Created backups directory\n');
  }

  // Use mongoexport to backup (more portable than mongodump)
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB;

  // Collections to backup
  const collections = [
    'users',
    'companies',
    'departments',
    'conversations',
    'messages',
    'settings',
    'groups'
  ];

  const backupData = {
    timestamp,
    dbName,
    collections: {}
  };

  console.log('📦 Backing up collections...\n');

  // Use MongoDB driver to export data
  const mongoose = require('mongoose');

  try {
    await mongoose.connect(uri, { dbName });
    console.log('✅ Connected to database\n');

    for (const collectionName of collections) {
      try {
        const collection = mongoose.connection.collection(collectionName);
        const count = await collection.countDocuments();
        const data = await collection.find({}).toArray();

        backupData.collections[collectionName] = {
          count,
          data
        };

        console.log(`✅ ${collectionName}: ${count} documents`);
      } catch (err) {
        console.log(`⚠️  ${collectionName}: Collection not found or empty`);
        backupData.collections[collectionName] = { count: 0, data: [] };
      }
    }

    // Write backup file
    fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));

    console.log('\n📊 Backup Summary:');
    console.log('  File:', backupFile);
    console.log('  Size:', (fs.statSync(backupFile).size / 1024 / 1024).toFixed(2), 'MB');
    console.log('  Collections:', Object.keys(backupData.collections).length);

    const totalDocs = Object.values(backupData.collections).reduce((sum, col) => sum + col.count, 0);
    console.log('  Total documents:', totalDocs);

    console.log('\n✅ Backup completed successfully!');
    console.log('\n💡 To restore this backup:');
    console.log(`   node scripts/restore-database.js ${backupFile}`);

  } catch (error) {
    console.error('\n❌ Backup failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

backupDatabase();
