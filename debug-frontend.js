// Frontend debugging script
const axios = require('axios');

// Test API connectivity
async function testAPIConnectivity() {
  console.log('🔍 Testing API connectivity...');
  
  try {
    // Test backend health
    console.log('\n1. Testing backend health endpoint...');
    const healthResponse = await axios.get('http://localhost:5001/health');
    console.log('✅ Backend health:', healthResponse.status, healthResponse.data);
    
    // Test products API
    console.log('\n2. Testing products API...');
    const productsResponse = await axios.get('http://localhost:5001/api/products');
    console.log('✅ Products API:', productsResponse.status, 'Products count:', productsResponse.data.products?.length || 0);
    
    // Test applications API
    console.log('\n3. Testing applications API...');
    const appsResponse = await axios.get('http://localhost:5001/api/applications');
    console.log('✅ Applications API:', appsResponse.status, 'Applications count:', appsResponse.data.applications?.length || 0);
    
    // Test frontend proxy
    console.log('\n4. Testing frontend proxy...');
    const frontendResponse = await axios.get('http://localhost:3000/api/products');
    console.log('✅ Frontend proxy:', frontendResponse.status, 'Products via proxy:', frontendResponse.data.products?.length || 0);
    
    console.log('\n🎉 All API tests passed! No connectivity issues detected.');
    
  } catch (error) {
    console.error('❌ API test failed:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data
    });
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Suggestion: Check if the server is running on the expected port.');
    }
    
    if (error.response?.status === 404) {
      console.log('\n💡 Suggestion: Check if the API endpoint exists.');
    }
    
    if (error.response?.status >= 500) {
      console.log('\n💡 Suggestion: Check server logs for internal errors.');
    }
  }
}

// Test environment variables
function testEnvironmentConfig() {
  console.log('\n🔧 Checking environment configuration...');
  
  const requiredEnvVars = [
    'REACT_APP_API_URL',
    'REACT_APP_SUPABASE_URL',
    'REACT_APP_SUPABASE_ANON_KEY'
  ];
  
  console.log('Frontend .env file should contain:');
  requiredEnvVars.forEach(envVar => {
    console.log(`- ${envVar}`);
  });
  
  console.log('\nBackend should be running on port 5001');
  console.log('Frontend should be running on port 3000');
}

// Main debugging function
async function debugFrontend() {
  console.log('🚀 Frontend Debugging Script');
  console.log('============================\n');
  
  testEnvironmentConfig();
  await testAPIConnectivity();
  
  console.log('\n📋 Debug Summary:');
  console.log('- Check browser console for JavaScript errors');
  console.log('- Check Network tab for failed API requests');
  console.log('- Verify both servers are running (frontend:3000, backend:5001)');
  console.log('- Check if any React components are throwing errors');
}

if (require.main === module) {
  debugFrontend().catch(console.error);
}

module.exports = { debugFrontend, testAPIConnectivity };