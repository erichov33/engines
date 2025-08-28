-- Loan Affordability Scoring Schema
-- This schema defines tables for loan affordability assessment

-- Drop existing tables if they exist
DROP TABLE IF EXISTS public.affordability_assessments;
DROP TABLE IF EXISTS public.affordability_score_tiers;
DROP TABLE IF EXISTS public.affordability_thresholds;

-- Affordability Thresholds Table
CREATE TABLE public.affordability_thresholds (
    id SERIAL PRIMARY KEY,
    threshold_name VARCHAR(50) UNIQUE NOT NULL,
    threshold_value DECIMAL(10,4) NOT NULL,
    meaning TEXT NOT NULL,
    grade5_explanation TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Affordability Score Tiers Table
CREATE TABLE public.affordability_score_tiers (
    id SERIAL PRIMARY KEY,
    tier_name VARCHAR(20) UNIQUE NOT NULL,
    min_score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    meaning TEXT NOT NULL,
    grade5_explanation TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Affordability Assessments Table
CREATE TABLE public.affordability_assessments (
    id SERIAL PRIMARY KEY,
    application_id INTEGER NOT NULL,
    customer_name VARCHAR(255),
    
    -- Calculated Metrics
    disposable_monthly_income DECIMAL(12,2),
    monthly_loan_payment DECIMAL(12,2),
    dscr DECIMAL(8,4), -- Debt Service Coverage Ratio
    lti DECIMAL(8,4), -- Loan-to-Income Ratio
    affordability_ratio DECIMAL(8,4), -- Monthly payment to income ratio
    savings_buffer_ratio DECIMAL(8,4), -- Months of expenses covered by savings
    
    -- Scoring Results
    final_score INTEGER NOT NULL,
    final_tier VARCHAR(20) NOT NULL,
    affordability_level VARCHAR(50),
    grade5_explanation TEXT,
    
    -- Assessment Details
    evaluations JSONB, -- Detailed evaluation breakdown
    metrics JSONB, -- Raw metrics used in calculation
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert Default Affordability Thresholds
INSERT INTO public.affordability_thresholds (threshold_name, threshold_value, meaning, grade5_explanation) VALUES
('min_dscr', 1.0, 'Minimum Debt Service Coverage Ratio; income must cover debt obligations', 'You need to make enough money to pay back what you borrow. This is like making sure you earn enough to pay back money you borrowed from someone.'),
('max_lti', 0.5, 'Maximum Loan-to-Income Ratio; loan amount ≤ 50% of annual income', 'The money you borrow shouldn''t be more than half of what you make in a year. This keeps your loans manageable.'),
('max_affordability_ratio', 0.3, 'Maximum Monthly Loan Payment to Income Ratio; loan payment ≤ 30% income', 'Your monthly loan payment shouldn''t be more than 30% of what you make each month. This means if you make $1000, you shouldn''t pay more than $300 toward loans.'),
('min_savings_buffer_ratio', 3.0, 'Minimum Savings Buffer Ratio; savings must cover 3 months of expenses', 'You should have enough money saved to pay for 3 months of your regular bills, just in case something happens to your income.');

-- Insert Default Affordability Score Tiers
INSERT INTO public.affordability_score_tiers (tier_name, min_score, max_score, meaning, grade5_explanation) VALUES
('GREEN', 80, 100, 'Highly affordable: Strong income coverage, low loan burden, ample savings', 'Great job! You can easily afford your loans, they don''t take up too much of your money, and you have good savings. You''re in a strong position!'),
('YELLOW', 60, 79, 'Moderately affordable: Some concerns with loan burden or savings', 'You can handle your loans okay, but they might be taking up more of your money than ideal, or you might need to save more.'),
('RED', 0, 59, 'Low affordability: Significant issues with loan burden or savings', 'Warning! Your loans might be too big for your income, or you don''t have enough savings. This could cause serious problems if not fixed.');

-- Create indexes for better performance
CREATE INDEX idx_affordability_assessments_application_id ON public.affordability_assessments(application_id);
CREATE INDEX idx_affordability_assessments_tier ON public.affordability_assessments(final_tier);
CREATE INDEX idx_affordability_assessments_created_at ON public.affordability_assessments(created_at);

-- Add RLS (Row Level Security) policies if needed
ALTER TABLE public.affordability_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affordability_score_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affordability_assessments ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Allow authenticated users to read affordability thresholds" ON public.affordability_thresholds
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read affordability score tiers" ON public.affordability_score_tiers
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to manage affordability assessments" ON public.affordability_assessments
    FOR ALL USING (auth.role() = 'authenticated');

-- Grant necessary permissions
GRANT SELECT ON public.affordability_thresholds TO authenticated;
GRANT SELECT ON public.affordability_score_tiers TO authenticated;
GRANT ALL ON public.affordability_assessments TO authenticated;
GRANT USAGE ON SEQUENCE public.affordability_assessments_id_seq TO authenticated;

COMMIT;

-- Display success message
SELECT 'Affordability scoring schema created successfully!' as status;