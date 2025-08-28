-- Complete Workflow Schema for Supabase
-- Execute this entire script in your Supabase SQL Editor
-- This creates all workflow automation tables

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Table to store workflow rules
CREATE TABLE IF NOT EXISTS workflow_rules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 0, -- Higher number = higher priority
    created_by BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to store rule conditions (AND logic within a rule)
CREATE TABLE IF NOT EXISTS workflow_conditions (
    id BIGSERIAL PRIMARY KEY,
    rule_id BIGINT REFERENCES workflow_rules(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL, -- e.g., 'monthly_income', 'loan_amount', 'employment_type'
    operator VARCHAR(20) NOT NULL, -- e.g., 'gt', 'lt', 'eq', 'gte', 'lte', 'in', 'not_in', 'contains'
    value TEXT NOT NULL, -- JSON string for complex values
    condition_group INTEGER DEFAULT 0, -- For grouping conditions with OR logic
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to store rule actions (what happens when conditions are met)
CREATE TABLE IF NOT EXISTS workflow_actions (
    id BIGSERIAL PRIMARY KEY,
    rule_id BIGINT REFERENCES workflow_rules(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL, -- e.g., 'auto_approve', 'auto_reject', 'assign_reviewer', 'set_priority'
    action_data JSONB, -- Additional data for the action
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to log rule executions for audit purposes
CREATE TABLE IF NOT EXISTS workflow_executions (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT,
    rule_id BIGINT REFERENCES workflow_rules(id),
    conditions_met BOOLEAN NOT NULL,
    action_taken VARCHAR(100),
    execution_data JSONB, -- Details about what was evaluated
    executed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_workflow_rules_active ON workflow_rules(is_active, priority);
CREATE INDEX IF NOT EXISTS idx_workflow_conditions_rule ON workflow_conditions(rule_id);
CREATE INDEX IF NOT EXISTS idx_workflow_actions_rule ON workflow_actions(rule_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_app ON workflow_executions(application_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_rule ON workflow_executions(rule_id);

-- Insert sample workflow rules
INSERT INTO workflow_rules (name, description, is_active, priority)
SELECT 'High Income Auto Approval', 'Automatically approve applications with monthly income > $10,000 and loan amount < $50,000', true, 100
WHERE NOT EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Income Auto Approval');

INSERT INTO workflow_rules (name, description, is_active, priority)
SELECT 'Low Risk Business Loan', 'Auto approve business loans under $25,000 for employed applicants', true, 90
WHERE NOT EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'Low Risk Business Loan');

INSERT INTO workflow_rules (name, description, is_active, priority)
SELECT 'High Risk Rejection', 'Automatically reject applications with very high loan-to-income ratio', true, 200
WHERE NOT EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Risk Rejection');

-- Insert sample conditions for High Income Auto Approval rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Income Auto Approval'),
    'monthly_income',
    'greater_than',
    '10000',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Income Auto Approval')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'High Income Auto Approval' AND wc.field_name = 'monthly_income'
);

INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Income Auto Approval'),
    'loan_amount',
    'less_than',
    '50000',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Income Auto Approval')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'High Income Auto Approval' AND wc.field_name = 'loan_amount'
);

INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Income Auto Approval'),
    'employment_status',
    'in',
    'employed,self_employed',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Income Auto Approval')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'High Income Auto Approval' AND wc.field_name = 'employment_status'
);

-- Insert sample actions for High Income Auto Approval rule
INSERT INTO workflow_actions (rule_id, action_type, action_data)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Income Auto Approval'),
    'update_status',
    '{"status": "approved", "reason": "High income, low risk profile"}'
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Income Auto Approval')
AND NOT EXISTS (
    SELECT 1 FROM workflow_actions wa 
    JOIN workflow_rules wr ON wa.rule_id = wr.id 
    WHERE wr.name = 'High Income Auto Approval'
);

-- Insert sample conditions for Low Risk Business Loan rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'Low Risk Business Loan'),
    'loan_amount',
    'less_than',
    '25000',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'Low Risk Business Loan')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'Low Risk Business Loan' AND wc.field_name = 'loan_amount'
);

INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'Low Risk Business Loan'),
    'employment_status',
    'equals',
    'employed',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'Low Risk Business Loan')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'Low Risk Business Loan' AND wc.field_name = 'employment_status'
);

-- Insert sample actions for Low Risk Business Loan rule
INSERT INTO workflow_actions (rule_id, action_type, action_data)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'Low Risk Business Loan'),
    'update_status',
    '{"status": "approved", "reason": "Low amount business loan for employed applicant"}'
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'Low Risk Business Loan')
AND NOT EXISTS (
    SELECT 1 FROM workflow_actions wa 
    JOIN workflow_rules wr ON wa.rule_id = wr.id 
    WHERE wr.name = 'Low Risk Business Loan'
);

-- Insert sample conditions for High Risk Rejection rule
INSERT INTO workflow_conditions (rule_id, field_name, operator, value, condition_group)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Risk Rejection'),
    'debt_to_income_ratio',
    'greater_than',
    '10',
    0
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Risk Rejection')
AND NOT EXISTS (
    SELECT 1 FROM workflow_conditions wc 
    JOIN workflow_rules wr ON wc.rule_id = wr.id 
    WHERE wr.name = 'High Risk Rejection' AND wc.field_name = 'debt_to_income_ratio'
);

-- Insert sample actions for High Risk Rejection rule
INSERT INTO workflow_actions (rule_id, action_type, action_data)
SELECT 
    (SELECT id FROM workflow_rules WHERE name = 'High Risk Rejection'),
    'update_status',
    '{"status": "rejected", "reason": "Debt to income ratio too high"}'
WHERE EXISTS (SELECT 1 FROM workflow_rules WHERE name = 'High Risk Rejection')
AND NOT EXISTS (
    SELECT 1 FROM workflow_actions wa 
    JOIN workflow_rules wr ON wa.rule_id = wr.id 
    WHERE wr.name = 'High Risk Rejection'
);

-- Verify the setup
SELECT 'Workflow setup completed successfully!' as status;
SELECT COUNT(*) as total_rules FROM workflow_rules;
SELECT COUNT(*) as total_conditions FROM workflow_conditions;
SELECT COUNT(*) as total_actions FROM workflow_actions;