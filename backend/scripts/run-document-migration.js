const { supabase } = require('../config/supabase');
const fs = require('fs');
const path = require('path');

async function runDocumentMigration() {
  console.log('Running document processing migration...');
  
  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, '../migrations/004_create_document_processing_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`Found ${statements.length} SQL statements to execute`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      console.log(`\nExecuting statement ${i + 1}/${statements.length}...`);
      
      try {
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          console.error(`Error in statement ${i + 1}:`, error);
          console.log('Statement:', statement);
          console.log('Please execute this SQL manually in your Supabase SQL editor.');
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      } catch (err) {
        console.error(`Exception in statement ${i + 1}:`, err.message);
        console.log('Statement:', statement);
        console.log('Please execute this SQL manually in your Supabase SQL editor.');
      }
    }
    
    console.log('\n🎉 Document processing migration completed!');
    
  } catch (error) {
    console.error('Migration failed:', error);
    console.log('\nPlease execute the migration file manually in your Supabase SQL editor:');
    console.log('File: /Users/tadi/engines/backend/migrations/004_create_document_processing_table.sql');
  }
}

// Run if executed directly
if (require.main === module) {
  runDocumentMigration()
    .then(() => {
      console.log('Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration script failed:', error);
      process.exit(1);
    });
}

module.exports = { runDocumentMigration };