const { getSupabase } = require('../config/supabase');

async function createDocumentProcessingTable() {
  const supabase = getSupabase();
  
  try {
    // Create the document_processing_results table
    const { data, error } = await supabase.rpc('create_document_processing_table');
    
    if (error) {
      console.error('Error creating table:', error);
      return;
    }
    
    console.log('Document processing table created successfully');
    
  } catch (err) {
    console.error('Failed to create table:', err.message);
  }
}

// Alternative approach: Use raw SQL through Supabase
async function createTableDirectly() {
  const supabase = getSupabase();
  
  try {
    // First, let's check if the table already exists
    const { data: existingTable, error: checkError } = await supabase
      .from('document_processing_results')
      .select('id')
      .limit(1);
    
    if (!checkError) {
      console.log('Table already exists');
      return;
    }
    
    console.log('Table does not exist, will need to be created manually in Supabase dashboard');
    console.log('Please create the table with the following structure:');
    console.log(`
CREATE TABLE document_processing_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    processing_result JSONB NOT NULL,
    is_valid BOOLEAN NOT NULL DEFAULT false,
    confidence_score INTEGER DEFAULT 0,
    extracted_data JSONB DEFAULT '{}',
    validation_errors JSONB DEFAULT '[]',
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`);
    
    console.log('\nAlso add these columns to the applications table:');
    console.log(`
ALTER TABLE applications 
ADD COLUMN document_processing_completed BOOLEAN DEFAULT false,
ADD COLUMN document_validation_score INTEGER DEFAULT 0,
ADD COLUMN valid_documents_count INTEGER DEFAULT 0,
ADD COLUMN total_documents_count INTEGER DEFAULT 0;`);
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

if (require.main === module) {
  createTableDirectly();
}

module.exports = { createDocumentProcessingTable, createTableDirectly };