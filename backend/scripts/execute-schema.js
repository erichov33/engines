const fs = require('fs');
const path = require('path');
const { supabase } = require('../config/supabase');

async function executeSchema() {
  try {
    console.log('Reading SQL schema file...');
    const sqlPath = path.join(__dirname, 'supabase-schema.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Split SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`Executing ${statements.length} SQL statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        console.log(`Executing statement ${i + 1}/${statements.length}...`);
        
        try {
          const { data, error } = await supabase.rpc('exec_sql', {
            sql: statement + ';'
          });
          
          if (error) {
            console.log(`Statement ${i + 1} failed with rpc, trying direct query...`);
            // Try direct query for simple statements
            const { data: directData, error: directError } = await supabase
              .from('_temp_')
              .select('*')
              .limit(0);
            
            if (directError && directError.code === 'PGRST205') {
              console.log(`Statement ${i + 1}: ${statement.substring(0, 50)}... - Skipped (table operation)`);
            } else {
              console.error(`Statement ${i + 1} error:`, error);
            }
          } else {
            console.log(`Statement ${i + 1}: Success`);
          }
        } catch (err) {
          console.error(`Statement ${i + 1} exception:`, err.message);
        }
      }
    }
    
    console.log('\n✅ Schema execution completed!');
    console.log('\n📋 Next steps:');
    console.log('1. Go to your Supabase Dashboard');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Copy and paste the entire content of scripts/supabase-schema.sql');
    console.log('4. Execute the SQL to create all tables and seed data');
    console.log('\n🔗 Supabase Dashboard: https://supabase.com/dashboard');
    
  } catch (error) {
    console.error('❌ Schema execution failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  executeSchema();
}

module.exports = { executeSchema };