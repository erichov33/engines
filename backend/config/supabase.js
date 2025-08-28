const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create Supabase client with service role key for backend operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Initialize Supabase database connection
async function initializeSupabase() {
  try {
    console.log('Initializing Supabase connection...');
    
    // Test the connection
    const { data, error } = await supabase
      .from('users')
      .select('count')
      .limit(1);
    
    if (error) {
      console.log('⚠️  Tables not found. Please execute the SQL schema in Supabase dashboard.');
      console.log('📄 Schema file: /scripts/supabase-schema.sql');
      console.log('🔗 Supabase SQL Editor: https://supabase.com/dashboard/project/[your-project]/sql');
    } else {
      console.log('✅ Supabase connection established successfully');
    }
    
  } catch (error) {
    console.error('Error connecting to Supabase:', error);
    console.log('⚠️  Please check your Supabase configuration and ensure tables are created.');
    // Don't throw error to allow server to start
  }
}





// Get Supabase client
function getSupabase() {
  return supabase;
}

module.exports = {
  initializeSupabase,
  getSupabase,
  supabase
};