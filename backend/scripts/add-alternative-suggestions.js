const { supabase } = require('../config/supabase');

async function addAlternativeSuggestionsColumn() {
  console.log('Adding alternative_suggestions column to decisions table...');
  
  try {
    // Check if column already exists
    const { data: columns, error: columnError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'decisions' 
          AND column_name = 'alternative_suggestions';
        `
      });
    
    if (columnError) {
      console.log('Using direct SQL approach...');
      console.log('Please execute this SQL in your Supabase SQL editor:');
      console.log(`
        ALTER TABLE decisions 
        ADD COLUMN IF NOT EXISTS alternative_suggestions JSONB;
        
        COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative product suggestions and improvement tips for declined applications';
      `);
      return;
    }
    
    if (columns && columns.length > 0) {
      console.log('✅ alternative_suggestions column already exists');
      return;
    }
    
    // Add the column
    const { error: addColumnError } = await supabase
      .rpc('exec_sql', {
        sql: `
          ALTER TABLE decisions 
          ADD COLUMN IF NOT EXISTS alternative_suggestions JSONB;
          
          COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative product suggestions and improvement tips for declined applications';
        `
      });
    
    if (addColumnError) {
      console.error('Error adding column:', addColumnError);
      console.log('Please execute this SQL manually in your Supabase SQL editor:');
      console.log(`
        ALTER TABLE decisions 
        ADD COLUMN IF NOT EXISTS alternative_suggestions JSONB;
        
        COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative product suggestions and improvement tips for declined applications';
      `);
    } else {
      console.log('✅ alternative_suggestions column added successfully');
    }
    
  } catch (error) {
    console.error('Exception:', error.message);
    console.log('Please execute this SQL manually in your Supabase SQL editor:');
    console.log(`
      ALTER TABLE decisions 
      ADD COLUMN IF NOT EXISTS alternative_suggestions JSONB;
      
      COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative product suggestions and improvement tips for declined applications';
    `);
  }
}

// Run if executed directly
if (require.main === module) {
  addAlternativeSuggestionsColumn()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { addAlternativeSuggestionsColumn };