-- Migration: Create document_processing_results table
-- This table stores OCR processing results for uploaded documents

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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_document_processing_application_id ON document_processing_results(application_id);
CREATE INDEX IF NOT EXISTS idx_document_processing_document_type ON document_processing_results(document_type);
CREATE INDEX IF NOT EXISTS idx_document_processing_is_valid ON document_processing_results(is_valid);
CREATE INDEX IF NOT EXISTS idx_document_processing_processed_at ON document_processing_results(processed_at);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_document_processing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_document_processing_updated_at
    BEFORE UPDATE ON document_processing_results
    FOR EACH ROW
    EXECUTE FUNCTION update_document_processing_updated_at();

-- Add new columns to applications table for document processing tracking
-- Note: These columns may already exist in the applications table
-- ALTER TABLE applications 
-- ADD COLUMN IF NOT EXISTS document_processing_completed BOOLEAN DEFAULT false,
-- ADD COLUMN IF NOT EXISTS document_validation_score INTEGER DEFAULT 0 CHECK (document_validation_score >= 0 AND document_validation_score <= 100),
-- ADD COLUMN IF NOT EXISTS valid_documents_count INTEGER DEFAULT 0,
-- ADD COLUMN IF NOT EXISTS total_documents_count INTEGER DEFAULT 0;

-- Create index for document processing status
CREATE INDEX IF NOT EXISTS idx_applications_document_processing ON applications(document_processing_completed);

-- Insert migration record
INSERT INTO schema_migrations (version, applied_at) 
VALUES ('004_create_document_processing_table', CURRENT_TIMESTAMP)
ON CONFLICT (version) DO NOTHING;