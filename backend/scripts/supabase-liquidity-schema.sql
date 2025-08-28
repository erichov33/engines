-- Liquidity Scoring Schema for Supabase
-- Execute this in your Supabase SQL Editor

-- Liquidity Thresholds Configuration Table
CREATE TABLE IF NOT EXISTS liquidity_thresholds (
    id BIGSERIAL PRIMARY KEY,
    threshold_name TEXT NOT NULL UNIQUE,
    threshold_value DECIMAL(15,4) NOT NULL,
    description TEXT,
    grade5_explanation TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liquidity Metrics Configuration Table
CREATE TABLE IF NOT EXISTS liquidity_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_name TEXT NOT NULL UNIQUE,
    description TEXT,
    interpretation TEXT,
    grade5_explanation TEXT,
    calculation_method TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liquidity Score Tiers Configuration Table
CREATE TABLE IF NOT EXISTS liquidity_score_tiers (
    id BIGSERIAL PRIMARY KEY,
    tier_name TEXT NOT NULL UNIQUE CHECK (tier_name IN ('GREEN', 'YELLOW', 'RED')),
    min_score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    meaning TEXT NOT NULL,
    grade5_explanation TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liquidity Assessments Table
CREATE TABLE IF NOT EXISTS liquidity_assessments (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL,
    liquidity_score INTEGER NOT NULL,
    liquidity_tier TEXT NOT NULL CHECK (liquidity_tier IN ('GREEN', 'YELLOW', 'RED')),
    net_cash_flow DECIMAL(15,2),
    cash_flow_volatility DECIMAL(15,4),
    liquidity_ratio DECIMAL(15,4),
    days_of_cash INTEGER,
    min_end_of_month_balance DECIMAL(15,2),
    disposable_monthly_income DECIMAL(15,2),
    metrics_data JSONB NOT NULL,
    assessment_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- Insert default liquidity thresholds
INSERT INTO liquidity_thresholds (threshold_name, threshold_value, description, grade5_explanation) VALUES
('min_net_cash_flow', 0.0000, 'Requires positive net cash flow (inflows exceed outflows)', 'You should have more money coming in than going out. This is like having water flowing into a bucket faster than it''s leaking out.'),
('max_volatility', 0.3000, 'Cash flow volatility should not exceed 30%', 'The amount of money coming in and going out shouldn''t change too much from month to month. Big changes make it hard to plan.'),
('min_liquidity_ratio', 1.0000, 'Total inflows must at least equal total outflows', 'The money coming in should be at least the same as the money going out. If you get $2000, you shouldn''t spend more than $2000.'),
('min_days_of_cash', 30.0000, 'Must maintain at least 30 days of cash on hand', 'You should have enough money saved to last for a whole month if no new money came in. This is your emergency supply.'),
('min_end_of_month_balance', 0.0000, 'End-of-month balance must remain positive', 'By the end of each month, you should still have some money left in your account. Having zero or less than zero is not good.')
ON CONFLICT (threshold_name) DO NOTHING;

-- Insert default liquidity metrics
INSERT INTO liquidity_metrics (metric_name, description, interpretation, grade5_explanation, calculation_method) VALUES
('net_cash_flow', 'The total amount of money left after subtracting outflows from inflows.', 'A positive value means more money is coming in than going out; negative suggests cash flow issues.', 'This is what''s left after you count all money coming in and subtract all money going out. If this number is positive, that''s good! If it''s negative, you''re spending more than you get.', 'Total inflows - Total outflows'),
('cash_flow_volatility', 'How much cash flow fluctuates over time.', 'Lower volatility means more stable cash flow; higher volatility suggests unpredictability.', 'This shows if your money coming in and going out stays about the same each month or if it changes a lot. It''s easier when it''s steady.', 'Standard deviation of monthly cash flows / Mean monthly cash flow'),
('liquidity_ratio', 'The ratio of total inflows to total outflows.', 'Ratio > 1.0: More money coming in than going out (good). Ratio < 1.0: More money going out than coming in (concerning). Ratio = 1.0: Inflows and outflows are equal.', 'This compares the money you get to the money you spend. If this number is bigger than 1, it means you''re getting more than you''re spending - which is good! If it''s less than 1, you''re spending more than you get - which could be a problem.', 'Total inflows / Total outflows'),
('days_of_cash', 'The number of days the current cash balance can cover average daily expenses.', 'A higher value means more financial cushion; lower values suggest limited reserves.', 'This is how many days your savings would last if no new money came in. The more days you can last, the safer you are!', 'Current balance / Average daily expenses'),
('min_end_of_month_balance', 'The lowest balance observed at the end of any month.', 'A positive value indicates healthy end-of-month finances; negative suggests cash shortages.', 'This is the smallest amount of money you had left at the end of any month. If it''s less than zero, that means you ran out of money before the month ended - not good!', 'Minimum of all end-of-month balances'),
('disposable_monthly_income', 'Average monthly financial situation after accounting for expenses', 'Positive: Income exceeds expenses (good). Negative: Expenses exceed income (concerning). Near zero: Income and expenses are balanced.', 'This is how much money you have left each month after paying for everything. If it''s positive, you have extra money to save or spend on fun things! If it''s negative, you''re spending more than you make.', 'Average monthly income - Average monthly expenses')
ON CONFLICT (metric_name) DO NOTHING;

-- Insert default liquidity score tiers
INSERT INTO liquidity_score_tiers (tier_name, min_score, max_score, meaning, grade5_explanation) VALUES
('GREEN', 80, 100, 'Strong liquidity: Positive cash flow, low volatility, and ample reserves', 'Awesome! You have plenty of money coming in, it''s pretty steady, and you have good savings for emergencies. You''re in great shape!'),
('YELLOW', 60, 79, 'Moderate liquidity: Some concerns with cash flow or reserves', 'You''re doing okay with your money, but you might need to work on saving more or making your money flow more steady.'),
('RED', 0, 59, 'Poor liquidity: Significant issues with cash flow or reserves', 'Warning! You might be spending too much, not getting enough money in, or not saving enough. This needs to be fixed soon.')
ON CONFLICT (tier_name) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_liquidity_assessments_application_id ON liquidity_assessments(application_id);
CREATE INDEX IF NOT EXISTS idx_liquidity_assessments_created_at ON liquidity_assessments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_liquidity_assessments_tier ON liquidity_assessments(liquidity_tier);
CREATE INDEX IF NOT EXISTS idx_liquidity_thresholds_active ON liquidity_thresholds(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_liquidity_metrics_active ON liquidity_metrics(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_liquidity_tiers_active ON liquidity_score_tiers(is_active) WHERE is_active = TRUE;

-- Enable Row Level Security (RLS)
ALTER TABLE liquidity_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE liquidity_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE liquidity_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE liquidity_score_tiers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Enable read access for authenticated users" ON liquidity_assessments
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert access for authenticated users" ON liquidity_assessments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update access for authenticated users" ON liquidity_assessments
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON liquidity_thresholds
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON liquidity_metrics
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for authenticated users" ON liquidity_score_tiers
    FOR SELECT USING (auth.role() = 'authenticated');

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON liquidity_assessments TO authenticated;
GRANT SELECT ON liquidity_thresholds TO authenticated;
GRANT SELECT ON liquidity_metrics TO authenticated;
GRANT SELECT ON liquidity_score_tiers TO authenticated;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Create a view for easy liquidity assessment retrieval
CREATE OR REPLACE VIEW liquidity_assessment_summary AS
SELECT 
    la.id,
    la.application_id,
    la.liquidity_score,
    la.liquidity_tier,
    lst.meaning as tier_meaning,
    lst.grade5_explanation as tier_explanation,
    la.net_cash_flow,
    la.cash_flow_volatility,
    la.liquidity_ratio,
    la.days_of_cash,
    la.min_end_of_month_balance,
    la.disposable_monthly_income,
    la.assessment_date,
    la.created_at
FROM liquidity_assessments la
JOIN liquidity_score_tiers lst ON la.liquidity_tier = lst.tier_name
WHERE lst.is_active = TRUE;

-- Grant access to the view
GRANT SELECT ON liquidity_assessment_summary TO authenticated;