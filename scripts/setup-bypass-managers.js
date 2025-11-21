// scripts/setup-bypass-managers.js
require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

async function setupBypassManagers() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB || 'testcruddb';
    
    await mongoose.connect(mongoUri, { dbName });
    console.log('Connected to MongoDB Atlas');
    
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    const Company = mongoose.model('Company', new mongoose.Schema({}, { strict: false }));
    
    const bypassCompanyId = '673c1234567890abcdef1001';
    
    let demoCompany = await Company.findById(bypassCompanyId);
    
    if (!demoCompany) {
      console.log('Creating Demo Company for bypass managers...');
      demoCompany = await Company.create({
        _id: bypassCompanyId,
        name: 'Demo Company',
        slug: 'demo-company',
        status: 'active',
        plan: 'pro'
      });
      console.log('Demo Company created');
    } else {
      console.log('Demo Company already exists');
    }
    
    console.log(`Company: ${demoCompany.name}`);
    
    const usersToAssign = await User.find({ 
      role: 'user'
    }).limit(10).lean();
    
    console.log(`Assigning ${usersToAssign.length} users to Demo Company`);
    
    for (const user of usersToAssign) {
      await User.updateOne(
        { _id: user._id },
        { $set: { company_id: bypassCompanyId } }
      );
      console.log(`  - ${user.email}`);
    }
    
    const demoCompanyUsers = await User.countDocuments({ company_id: bypassCompanyId });
    const managers = await User.countDocuments({ company_id: bypassCompanyId, role: 'manager' });
    const regularUsers = await User.countDocuments({ company_id: bypassCompanyId, role: 'user' });
    
    console.log('');
    console.log('SETUP COMPLETE');
    console.log(`Total Users: ${demoCompanyUsers}`);
    console.log(`Managers: ${managers}`);
    console.log(`Regular Users: ${regularUsers}`);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

setupBypassManagers();