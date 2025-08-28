-- Workflow Rules Schema for Automated Decision Making
-- This schema supports flexible rule-based automation for loan applications

-- Table to store workflow rules
CREATE TABLE IF NOT EXISTS workflow_rules (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 0, -- Higher number = higher priority
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store rule conditions (AND logic within a rule)
CREATE TABLE IF NOT EXISTS workflow_conditions (
    id SERIAL PRIMARY KEY,
    rule_id INTEGER REFERENCES workflow_rules(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL, -- e.g., 'monthly_income', 'loan_amount', 'employment_type'
    operator VARCHAR(20) NOT NULL, -- e.g., 'gt', 'lt', 'eq', 'gte', 'lte', 'in', 'not_in', 'contains'
    value TEXT NOT NULL, -- JSON string for complex values
    condition_group INTEGER DEFAULT 0, -- For grouping conditions with OR logic
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store rule actions (what happens when conditions are met)
CREATE TABLE IF NOT EXISTS workflow_actions (
    id SERIAL PRIMARY KEY,
    rule_id INTEGER REFERENCES workflow_rules(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL, -- e.g., 'auto_approve', 'auto_reject', 'assign_reviewer', 'set_priority'
    action_data JSONB, -- Additional data for the action
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to log rule executions for audit purposes
CREATE TABLE IF NOT EXISTS workflow_executions (
    id SERIAL PRIMARY KEY,
    application_id INTEGER REFERENCES applications(id),
    rule_id INTEGER REFERENCES workflow_rules(id),
    conditions_met BOOLEAN NOT NULL,
    action_taken VARCHAR(100),
    execution_data JSONB, -- Details about what was evaluated
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_workflow_rules_active ON workflow_rules(is_active, priority);
CREATE INDEX IF NOT EXISTS idx_workflow_conditions_rule ON workflow_conditions(rule_id);
CREATE INDEX IF NOT EXISTS idx_workflow_actions_rule ON workflow_actions(rule_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_app ON workflow_executions(application_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_rule ON workflow_executions(rule_id);

-- Insert some example rules
INSERT INTO workflow_rules (name, description, is_active, priority) VALUES
('High Income Auto Approval', 'Automatically approve applications with monthly income > $10,000 and loan amount < $50,000', true, 100),
('Low Risk Business Loan', 'Auto approve business loans under $25,000 for employed applicants', true, 90),
('High Risk Rejection', 'Automatically reject applications with very high loan-to-income ratio', true, 200);

-- Example conditions for High Income Auto Approval rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group) VALUES
(1, 'monthly_income', 'gt', '10000', 0),
(1, 'loan_amount', 'lt', '50000', 0),
(1, 'employment_type', 'in', '["employed", "self_employed"]', 0);

-- Example action for High Income Auto Approval rule
INSERT INTO workflow_actions (rule_id, action_type, action_data) VALUES
(1, 'auto_approve', '{"reason": "High income, low risk profile", "confidence": 0.95}');

-- Example conditions for Low Risk Business Loan rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group) VALUES
(2, 'loan_amount', 'lt', '25000', 0),
(2, 'employment_type', 'eq', 'employed', 0),
(2, 'loan_purpose', 'contains', 'business', 0);

-- Example action for Low Risk Business Loan rule
INSERT INTO workflow_actions (rule_id, action_type, action_data) VALUES
(2, 'auto_approve', '{"reason": "Low amount business loan for employed applicant", "confidence": 0.85}');

-- Example conditions for High Risk Rejection rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group) VALUES
(3, 'loan_to_income_ratio', 'gt', '10', 0);

-- Example action for High Risk Rejection rule
INSERT INTO workflow_actions (rule_id, action_type, action_data) VALUES
(3, 'auto_reject', '{"reason": "Loan amount exceeds 10x monthly income", "confidence": 0.99}');

COMMIT;