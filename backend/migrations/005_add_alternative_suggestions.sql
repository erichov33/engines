-- Add alternative_suggestions column to decisions table
ALTER TABLE decisions 
ADD COLUMN alternative_suggestions JSONB;

-- Add comment to describe the column
COMMENT ON COLUMN decisions.alternative_suggestions IS 'JSON data containing alternative suggestions and reapplication advice for declined applications';