const { getSupabase } = require('../config/supabase');
const fs = require('fs');
const path = require('path');

/**
 * Execute the workflow schema SQL to create tables
 */
async function setupWorkflowSchema() {
  const supabase = getSupabase();
  
  try {
    console.log('🔄 Setting up workflow schema...');
    
    // Read the SQL schema file
    const schemaPath = path.join(__dirname, 'workflow-schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = schemaSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`Executing statement ${i + 1}/${statements.length}...`);
          const { error } = await supabase.rpc('exec_sql', { sql_query: statement });
          
          if (error) {
            // Try direct execution if RPC fails
            console.log('RPC failed, trying direct execution...');
            const { error: directError } = await supabase
              .from('_temp_sql_execution')
              .select('1')
              .limit(0); // This will fail but might give us better error info
            
            console.warn(`Warning on statement ${i + 1}:`, error.message);
          } else {
            console.log(`✅ Statement ${i + 1} executed successfully`);
          }
        } catch (execError) {
          console.warn(`Warning executing statement ${i + 1}:`, execError.message);
        }
      }
    }
    
    // Test if tables were created by trying to query them
    console.log('🔍 Verifying table creation...');
    
    const { data: rules, error: rulesError } = await supabase
      .from('workflow_rules')
      .select('count')
      .limit(0);
    
    if (rulesError) {
      console.error('❌ Workflow tables not accessible:', rulesError.message);
      console.log('\n📋 Manual Setup Required:');
      console.log('1. Go to your Supabase dashboard');
      console.log('2. Navigate to SQL Editor');
      console.log('3. Copy and paste the contents of workflow-schema.sql');
      console.log('4. Execute the SQL to create the tables');
      console.log('5. Then run the liquidity workflow rules script');
      return false;
    } else {
      console.log('✅ Workflow tables are accessible!');
      return true;
    }
    
  } catch (error) {
    console.error('❌ Error setting up workflow schema:', error);
    return false;
  }
}

// Run the script if called directly
if (require.main === module) {
  setupWorkflowSchema()
    .then((success) => {
      if (success) {
        console.log('\n🎉 Workflow schema setup completed!');
      } else {
        console.log('\n⚠️  Manual setup required - see instructions above');
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Failed to setup workflow schema:', error);
      process.exit(1);
    });
}

module.exports = { setupWorkflowSchema };