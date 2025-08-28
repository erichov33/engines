-- Complete Supabase Migration Script
-- Execute this entire script in your Supabase SQL Editor
-- This includes both the document processing table and alternative suggestions column

-- 1. Create document_processing_results table with correct data types
CREATE TABLE IF NOT EXISTS document_processing_results (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT REFERENCES applications(id) ON DELETE CASCADE,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('id', 'payslip', 'bank_statement', 'employment_letter')),
    processing_result JSONB NOT NULL,
    is_valid BOOLEAN NOT NULL DEFAULT false,
    confidence_score INTEGER DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
    extracted_data JSONB DEFAULT '{}',
    validation_errors JSONB DEFAULT '[]',
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_document_processing_application_id ON document_processing_results(application_id);
CREATE INDEX IF NOT EXISTS idx_document_processing_document_type ON document_processing_results(document_type);
CREATE INDEX IF NOT EXISTS idx_document_processing_is_valid ON document_processing_results(is_valid);
CREATE INDEX IF NOT EXISTS idx_document_processing_processed_at ON document_processing_results(processed_at);

-- 3. Add trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_document_processing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create trigger
CREATE TRIGGER trigger_update_document_processing_updated_at
    BEFORE UPDATE ON document_processing_results
    FOR EACH ROW
    EXECUTE FUNCTION update_document_processing_updated_at();

-- 5. Create index for document processing status on applications
CREATE INDEX IF NOT EXISTS idx_applications_document_processing ON applications(status);

-- 6. Add alternative_suggestions column to decisions table
ALTER TABLE decisions 
ADD COLUMN IF NOT EXISTS alternative_suggestions JSONB;

-- 7. Add comment to describe the alternative_suggestions column
COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative product suggestions and improvement tips for declined applications';

-- 8. Success message
SELECT 'All migrations completed successfully! Document processing and alternative suggestions features are now ready.' AS status;