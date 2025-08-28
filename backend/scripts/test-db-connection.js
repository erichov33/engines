const { supabase } = require('../config/supabase');

async function testDatabaseConnection() {
  console.log('🔍 Testing Supabase Database Connection...');
  console.log('=' .repeat(50));
  
  try {
    // Test 1: Basic connection
    console.log('\n1. Testing basic connection...');
    const { data: connectionTest, error: connectionError } = await supabase
      .from('_supabase_migrations')
      .select('*')
      .limit(1);
    
    if (connectionError) {
      console.log('❌ Connection test failed:', connectionError.message);
    } else {
      console.log('✅ Basic connection successful');
    }
    
    // Test 2: Check if products table exists
    console.log('\n2. Checking products table...');
    const { data: productsTest, error: productsError } = await supabase
      .from('products')
      .select('id, name')
      .limit(1);
    
    if (productsError) {
      if (productsError.code === 'PGRST205') {
        console.log('❌ Products table does not exist');
        console.log('   Error:', productsError.message);
      } else {
        console.log('❌ Products table error:', productsError.message);
      }
    } else {
      console.log('✅ Products table exists and accessible');
      console.log('   Sample data:', productsTest);
    }
    
    // Test 3: Check users table
    console.log('\n3. Checking users table...');
    const { data: usersTest, error: usersError } = await supabase
      .from('users')
      .select('id, email')
      .limit(1);
    
    if (usersError) {
      if (usersError.code === 'PGRST205') {
        console.log('❌ Users table does not exist');
      } else {
        console.log('❌ Users table error:', usersError.message);
      }
    } else {
      console.log('✅ Users table exists and accessible');
    }
    
    // Test 4: Check applications table
    console.log('\n4. Checking applications table...');
    const { data: appsTest, error: appsError } = await supabase
      .from('applications')
      .select('id, reference_number')
      .limit(1);
    
    if (appsError) {
      if (appsError.code === 'PGRST205') {
        console.log('❌ Applications table does not exist');
      } else {
        console.log('❌ Applications table error:', appsError.message);
      }
    } else {
      console.log('✅ Applications table exists and accessible');
    }
    
    // Test 5: Check decisions table
    console.log('\n5. Checking decisions table...');
    const { data: decisionsTest, error: decisionsError } = await supabase
      .from('decisions')
      .select('id')
      .limit(1);
    
    if (decisionsError) {
      if (decisionsError.code === 'PGRST205') {
        console.log('❌ Decisions table does not exist');
      } else {
        console.log('❌ Decisions table error:', decisionsError.message);
      }
    } else {
      console.log('✅ Decisions table exists and accessible');
    }
    
    // Summary
    console.log('\n' + '=' .repeat(50));
    console.log('📋 SUMMARY:');
    
    const missingTables = [];
    if (productsError?.code === 'PGRST205') missingTables.push('products');
    if (usersError?.code === 'PGRST205') missingTables.push('users');
    if (appsError?.code === 'PGRST205') missingTables.push('applications');
    if (decisionsError?.code === 'PGRST205') missingTables.push('decisions');
    
    if (missingTables.length > 0) {
      console.log('❌ Missing tables:', missingTables.join(', '));
      console.log('\n🔧 NEXT STEPS:');
      console.log('1. Go to your Supabase Dashboard: https://supabase.com/dashboard');
      console.log('2. Navigate to SQL Editor');
      console.log('3. Copy and paste the SQL from scripts/setup-guide.md');
      console.log('4. Execute the SQL to create all tables');
      console.log('5. Run this test again: node scripts/test-db-connection.js');
    } else {
      console.log('✅ All required tables exist!');
      console.log('🚀 Your database is ready to use.');
    }
    
  } catch (error) {
    console.error('❌ Unexpected error during testing:', error);
  }
}

// Test environment variables
function testEnvironmentVariables() {
  console.log('🔧 Environment Variables Check:');
  console.log('=' .repeat(50));
  
  const requiredVars = [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY'
  ];
  
  let allPresent = true;
  
  requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (value) {
      console.log(`✅ ${varName}: ${value.substring(0, 20)}...`);
    } else {
      console.log(`❌ ${varName}: Missing`);
      allPresent = false;
    }
  });
  
  if (!allPresent) {
    console.log('\n❌ Some environment variables are missing.');
    console.log('Please check your .env file.');
    return false;
  }
  
  console.log('\n✅ All environment variables are present.');
  return true;
}

// Run tests
async function runAllTests() {
  console.log('🧪 Supabase Database Diagnostic Tool');
  console.log('=' .repeat(50));
  
  // Test environment variables first
  const envOk = testEnvironmentVariables();
  
  if (envOk) {
    // Test database connection
    await testDatabaseConnection();
  }
  
  console.log('\n🏁 Diagnostic complete.');
}

// Run if called directly
if (require.main === module) {
  runAllTests();
}

module.exports = { testDatabaseConnection, testEnvironmentVariables };