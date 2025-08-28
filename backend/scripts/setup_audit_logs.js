const { supabase } = require('../config/supabase');
const fs = require('fs');
const path = require('path');

async function setupAuditLogs() {
  try {
    console.log('Setting up audit_logs table...');
    
    // Create the table using raw SQL
    const { data, error } = await supabase
      .from('audit_logs')
      .select('id')
      .limit(1);
    
    if (error && error.code === 'PGRST116') {
      console.log('audit_logs table does not exist, creating it...');
      
      // Since we can't execute DDL directly, let's try to insert a test record
      // This will fail but give us information about the table structure
      const { error: insertError } = await supabase
        .from('audit_logs')
        .insert({
          id: 'test',
          timestamp: new Date().toISOString(),
          action: 'test',
          level: 'info',
          description: 'Test entry'
        });
      
      if (insertError) {
        console.error('Table does not exist. Please create it manually in Supabase dashboard:', insertError);
        console.log('\nSQL to create the table:');
        console.log(`
CREATE TABLE public.audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  action TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'error', 'success')),
  description TEXT,
  user_id TEXT,
  username TEXT,
  user_name TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);`);
        return;
      }
    } else if (error) {
      console.error('Error checking audit_logs table:', error);
      return;
    }
    
    console.log('audit_logs table exists and is accessible!');
    
  } catch (err) {
    console.error('Error setting up audit logs:', err);
  }
}

// Run if called directly
if (require.main === module) {
  setupAuditLogs().then(() => {
    console.log('Setup complete');
    process.exit(0);
  }).catch(err => {
    console.error('Setup failed:', err);
    process.exit(1);
  });
}

module.exports = { setupAuditLogs };