// Script to create an admin user
// Usage: node scripts/create-admin.js

const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createAdmin() {
  console.log('\n=== Create Admin User ===\n');

  const email = await question('Email: ');
  const password = await question('Password: ');
  const name = await question('Name: ');

  try {
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        name,
        role: 'admin'
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log('\n✅ Admin user created successfully!');
      console.log('\nUser ID:', data.user._id);
      console.log('Email:', data.user.email);
      console.log('Name:', data.user.name);
      console.log('Role:', data.user.role);
      console.log('\nToken:', data.token);
      console.log('\n💡 Save this token or login at /api/auth/login');
    } else {
      console.error('\n❌ Error:', data.error);
    }
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }

  rl.close();
}

createAdmin();
