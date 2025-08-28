-- Risk Assessment Schema for Supabase
-- Execute this in your Supabase SQL Editor

-- Risk Assessments Table
CREATE TABLE IF NOT EXISTS risk_assessments (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_percentage INTEGER NOT NULL,
    risk_tier TEXT NOT NULL CHECK (risk_tier IN ('GREEN', 'YELLOW', 'RED')),
    risk_level TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
    financial_metrics JSONB NOT NULL,
    evaluations JSONB NOT NULL,
    assessment_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- Financial Transactions Table (for risk calculation)
CREATE TABLE IF NOT EXISTS financial_transactions (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL,
    transaction_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('CREDIT', 'DEBIT')),
    description TEXT,
    balance_after DECIMAL(15,2),
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- Risk Thresholds Configuration Table
CREATE TABLE IF NOT EXISTS risk_thresholds (
    id BIGSERIAL PRIMARY KEY,
    threshold_name TEXT NOT NULL UNIQUE,
    threshold_value DECIMAL(15,4) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Risk Metrics Configuration Table
CREATE TABLE IF NOT EXISTS risk_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_name TEXT NOT NULL UNIQUE,
    metric_weight INTEGER NOT NULL DEFAULT 25,
    description TEXT,
    calculation_method TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Risk Score Tiers Configuration Table
CREATE TABLE IF NOT EXISTS risk_score_tiers (
    id BIGSERIAL PRIMARY KEY,
    tier_name TEXT NOT NULL UNIQUE CHECK (tier_name IN ('GREEN', 'YELLOW', 'RED')),
    min_score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default risk thresholds
INSERT INTO risk_thresholds (threshold_name, threshold_value, description) VALUES
('min_avg_balance', 5000.0000, 'Minimum required average account balance'),
('min_income_stability', 0.8000, 'Minimum income stability ratio (80%)'),
('max_overdraft_freq', 0.0500, 'Maximum allowed overdraft frequency (5%)'),
('min_expense_coverage', 1.5000, 'Minimum expense coverage ratio (1.5x)')
ON CONFLICT (threshold_name) DO NOTHING;

-- Insert default risk metrics
INSERT INTO risk_metrics (metric_name, metric_weight, description, calculation_method) VALUES
('avg_account_balance', 25, 'Average account balance over transaction period', 'Average of all balance_after values'),
('income_stability', 25, 'Stability of monthly income', '1 - (income_volatility / mean_income)'),
('overdraft_frequency', 25, 'Frequency of overdraft occurrences', 'Count of negative balances / total transactions'),
('expense_coverage_ratio', 25, 'Income to expense coverage ratio', 'Monthly income / monthly expenses')
ON CONFLICT (metric_name) DO NOTHING;

-- Insert default risk score tiers
INSERT INTO risk_score_tiers (tier_name, min_score, max_score, risk_level, description) VALUES
('GREEN', 80, 100, 'Low', 'Low risk: Adequate cash reserves, stable income, and good expense coverage'),
('YELLOW', 60, 79, 'Medium', 'Medium risk: Some concerns with balance, income stability, or overdrafts'),
('RED', 0, 59, 'High', 'High risk: Significant issues with cash reserves, income, or overdrafts')
ON CONFLICT (tier_name) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_risk_assessments_application_id ON risk_assessments(application_id);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_created_at ON risk_assessments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_application_id ON financial_transactions(application_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_risk_thresholds_active ON risk_thresholds(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_risk_metrics_active ON risk_metrics(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_risk_tiers_active ON risk_score_tiers(is_active) WHERE is_active = TRUE;

-- Enable Row Level Security (RLS)
ALTER TABLE risk_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_score_tiers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (adjust based on your authentication setup)
CREATE POLICY "Enable read access for authenticated users" ON risk_assessments
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert access for authenticated users" ON risk_assessments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON financial_transactions
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert access for authenticated users" ON financial_transactions
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON risk_thresholds
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON risk_metrics
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON risk_score_tiers
    FOR SELECT USING (auth.role() = 'authenticated');

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON risk_assessments TO authenticated;
GRANT ALL ON financial_transactions TO authenticated;
GRANT SELECT ON risk_thresholds TO authenticated;
GRANT SELECT ON risk_metrics TO authenticated;
GRANT SELECT ON risk_score_tiers TO authenticated;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;