// scripts/shuffle-users.js
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

async function shuffleUsers() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB || 'testcruddb';

    if (!mongoUri) {
      console.error('MONGODB_URI not found in environment variables');
      process.exit(1);
    }

    await mongoose.connect(mongoUri, { dbName });
    console.log('Connected to MongoDB Atlas');

    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    const Company = mongoose.model('Company', new mongoose.Schema({}, { strict: false }));

    const users = await User.find({}).lean();
    console.log(`\nFound ${users.length} users in database`);

    if (users.length === 0) {
      console.log('No users found. Please create some users first.');
      process.exit(0);
    }

    let companies = await Company.find({}).lean();
    
    if (companies.length === 0) {
      console.log('\nNo companies found. Creating test companies...');
      const company1 = await Company.create({
        name: 'Acme Corporation',
        slug: 'acme-corp',
        status: 'active',
        plan: 'pro'
      });
      const company2 = await Company.create({
        name: 'TechStart Inc',
        slug: 'techstart-inc',
        status: 'active',
        plan: 'enterprise'
      });
      companies = [company1, company2];
      console.log('Created 2 test companies');
    }

    console.log(`\nFound ${companies.length} companies`);

    const roleDistribution = ['admin', 'manager', 'manager', 'user', 'user', 'user'];
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const roleIndex = i % roleDistribution.length;
      const newRole = roleDistribution[roleIndex];
      
      let companyId = null;
      if (newRole === 'manager' || newRole === 'user') {
        companyId = companies[i % companies.length]._id;
      }

      const updateData = {
        role: newRole,
        status: 'active',
        emailVerified: true,
        company_id: companyId,
        tokens: {
          balance: newRole === 'admin' ? 999999 : (newRole === 'manager' ? 50000 : 10000),
          used: 0,
          limit: newRole === 'admin' ? 999999 : (newRole === 'manager' ? 50000 : 10000),
          resetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      };

      await User.updateOne({ _id: user._id }, { $set: updateData });

      console.log(`\n✓ Updated: ${user.email}`);
      console.log(`  Role: ${newRole}`);
      console.log(`  Company: ${companyId ? companies.find(c => c._id.toString() === companyId.toString())?.name : 'None (Admin)'}`);
      console.log(`  Tokens: ${updateData.tokens.balance}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('SUMMARY OF UPDATED USERS:');
    console.log('='.repeat(60));

    const updatedUsers = await User.find({}).populate('company_id', 'name').lean();
    
    const byRole = {
      admin: updatedUsers.filter(u => u.role === 'admin'),
      manager: updatedUsers.filter(u => u.role === 'manager'),
      user: updatedUsers.filter(u => u.role === 'user')
    };

    console.log(`\nADMINS (${byRole.admin.length}):`);
    byRole.admin.forEach(u => {
      console.log(`  - ${u.email} | Tokens: ${u.tokens?.balance || 0}`);
    });

    console.log(`\nMANAGERS (${byRole.manager.length}):`);
    byRole.manager.forEach(u => {
      console.log(`  - ${u.email} | Company: ${u.company_id?.name || 'None'} | Tokens: ${u.tokens?.balance || 0}`);
    });

    console.log(`\nUSERS (${byRole.user.length}):`);
    byRole.user.forEach(u => {
      console.log(`  - ${u.email} | Company: ${u.company_id?.name || 'None'} | Tokens: ${u.tokens?.balance || 0}`);
    });

    console.log('\n' + '='.repeat(60));
    console.log('COMPANIES:');
    console.log('='.repeat(60));
    companies.forEach(c => {
      const companyUsers = updatedUsers.filter(u => u.company_id?._id?.toString() === c._id.toString());
      const managers = companyUsers.filter(u => u.role === 'manager');
      const regularUsers = companyUsers.filter(u => u.role === 'user');
      console.log(`\n${c.name} (${c.plan}):`);
      console.log(`  Managers: ${managers.length}`);
      console.log(`  Users: ${regularUsers.length}`);
      console.log(`  Total: ${companyUsers.length}`);
    });

    console.log('\n✓ All users shuffled!');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

shuffleUsers();