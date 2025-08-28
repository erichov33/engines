-- Risk Assessment Schema for Financial Risk Scoring
-- This schema supports the comprehensive risk scoring system

-- Risk Assessments Table
CREATE TABLE IF NOT EXISTS risk_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_percentage INTEGER NOT NULL,
    risk_tier TEXT NOT NULL CHECK (risk_tier IN ('GREEN', 'YELLOW', 'RED')),
    risk_level TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
    financial_metrics TEXT NOT NULL, -- JSON string containing all calculated metrics
    evaluations TEXT NOT NULL, -- JSON string containing detailed evaluations
    assessment_date TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- Financial Transactions Table (for risk calculation)
CREATE TABLE IF NOT EXISTS financial_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    transaction_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('CREDIT', 'DEBIT')),
    description TEXT,
    balance_after DECIMAL(15,2),
    category TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- Risk Thresholds Configuration Table
CREATE TABLE IF NOT EXISTS risk_thresholds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    threshold_name TEXT UNIQUE NOT NULL,
    threshold_value DECIMAL(10,4) NOT NULL,
    description TEXT NOT NULL,
    grade5_explanation TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Risk Metrics Configuration Table
CREATE TABLE IF NOT EXISTS risk_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_name TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    interpretation TEXT NOT NULL,
    grade5_explanation TEXT NOT NULL,
    weight INTEGER DEFAULT 25,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Risk Score Tiers Configuration Table
CREATE TABLE IF NOT EXISTS risk_score_tiers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tier_name TEXT UNIQUE NOT NULL,
    min_score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    meaning TEXT NOT NULL,
    grade5_explanation TEXT NOT NULL,
    color_code TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert default risk thresholds
INSERT OR REPLACE INTO risk_thresholds (threshold_name, threshold_value, description, grade5_explanation) VALUES
('min_avg_balance', 5000.0000, 'Minimum required average balance to ensure adequate cash reserves', 'Try to keep at least 5000 in your account on average. This is like having a safety net in case something unexpected happens.'),
('min_income_stability', 0.8000, 'Income stability requirement; income should not vary more than 20%', 'Your money coming in should stay mostly the same each month. Big ups and downs in your income make it hard to plan ahead.'),
('max_overdraft_freq', 0.0500, 'Maximum allowed overdraft frequency; no more than 5% of transactions overdrawn', 'You shouldn''t spend more money than you have in your account. This should happen very rarely - less than 5 times out of 100.'),
('min_expense_coverage', 1.5000, 'Minimum expense coverage ratio; income should be at least 1.5x expenses', 'The money you get should be at least one and a half times more than what you spend. If you spend $1000, you should get at least $1500.');

-- Insert default risk metrics
INSERT OR REPLACE INTO risk_metrics (metric_name, description, interpretation, grade5_explanation) VALUES
('avg_account_balance', 'The average of the balances after each transaction.', 'Represents the average actual balance held in the account, weighted by the frequency of transactions. It gives a general idea of the account''s typical balance. A low average balance indicates a higher risk of liquidity issues.', 'This is how much money you usually have in your account. Having more is better because it means you have a safety cushion!'),
('min_balance', 'The lowest balance observed in the account during the period.', 'A low value may indicate periods of financial stress or insufficient funds.', 'This is when your account had the least money in it. If it was very low, you might have almost run out of money.'),
('balance_volatility', 'How much the account balance fluctuates over time.', 'Lower volatility means more stable finances, while higher volatility suggests instability.', 'This shows how much your account balance jumps up and down. It''s better when it stays more steady instead of changing a lot.'),
('monthly_income', 'The average amount of income received each month.', 'A higher value indicates stronger income generation.', 'This is how much money you get each month. More money coming in is usually better!'),
('income_volatility', 'How consistent the monthly income is over time.', 'Lower volatility means more predictable income, while higher volatility suggests irregular earnings.', 'This shows if you get about the same amount of money each month or if it changes a lot. It''s easier to plan when you know how much you''ll get.'),
('monthly_expenses', 'The average amount spent on expenses each month.', 'A lower value relative to income indicates better financial health.', 'This is how much money you spend each month. Spending less than what you get is good!'),
('expense_coverage_ratio', 'The ratio of monthly income to monthly expenses.', 'A ratio greater than 1 indicates that the average monthly income is sufficient to cover the average monthly expenses. A ratio less than 1 suggests that the average monthly expenses exceed the average monthly income, indicating a potential financial deficit. A ratio above 1.5 means income comfortably covers expenses; below 1.5 suggests financial strain.', 'This compares how much money you get to how much you spend. If you get $1500 and spend $1000, your ratio is 1.5, which is good! That means you have extra money left over.'),
('overdraft_frequency', 'The proportion (percentage if multiplied by 100) of transactions that caused a negative balance (overdraft).', 'It shows the proportion of transactions that caused an overdraft. A lower percentage indicates better financial management; higher values suggest frequent overdrafts.', 'This is how often you try to spend more money than you have. This shouldn''t happen very often if you''re keeping track of your money well.');

-- Insert default risk score tiers
INSERT OR REPLACE INTO risk_score_tiers (tier_name, min_score, max_score, risk_level, meaning, grade5_explanation, color_code) VALUES
('GREEN', 80, 100, 'Low', 'Low risk: Adequate cash reserves, stable income, and good expense coverage', 'Great job! Your money habits are working well. You have good savings, steady income, and you don''t spend too much.', '#22c55e'),
('YELLOW', 60, 79, 'Medium', 'Medium risk: Some concerns with balance, income stability, or overdrafts', 'You''re doing okay, but there are some things to improve, like maybe saving more or keeping better track of your spending.', '#eab308'),
('RED', 0, 59, 'High', 'High risk: Significant issues with cash reserves, income, or overdrafts', 'Warning! You need to make some changes in how you handle your money. You might be spending too much or not saving enough.', '#ef4444');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_risk_assessments_application_id ON risk_assessments(application_id);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_tier ON risk_assessments(risk_tier);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_date ON risk_assessments(assessment_date);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_application_id ON financial_transactions(application_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_type ON financial_transactions(transaction_type);

-- Create triggers to update timestamps
CREATE TRIGGER IF NOT EXISTS update_risk_assessments_timestamp 
    AFTER UPDATE ON risk_assessments
    BEGIN
        UPDATE risk_assessments SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_risk_thresholds_timestamp 
    AFTER UPDATE ON risk_thresholds
    BEGIN
        UPDATE risk_thresholds SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_risk_metrics_timestamp 
    AFTER UPDATE ON risk_metrics
    BEGIN
        UPDATE risk_metrics SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_risk_score_tiers_timestamp 
    AFTER UPDATE ON risk_score_tiers
    BEGIN
        UPDATE risk_score_tiers SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;