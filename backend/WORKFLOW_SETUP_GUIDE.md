# Workflow Builder Setup Guide

## Issue Identified
The Workflow Builder module is incomplete because the required database tables don't exist in your Supabase database.

## Quick Fix (5 minutes)

### Step 1: Create Database Tables
1. **Go to Supabase Dashboard**: https://supabase.com/dashboard
2. **Select your project**
3. **Navigate to SQL Editor** (left sidebar)
4. **Copy the SQL below** and paste it into the SQL Editor
5. **Click "Run"** to execute

### Step 2: SQL to Execute
```sql
-- Complete Workflow Schema for Supabase
-- Execute this entire script in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Table to store workflow rules
CREATE TABLE IF NOT EXISTS workflow_rules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to store rule conditions
CREATE TABLE IF NOT EXISTS workflow_conditions (
    id BIGSERIAL PRIMARY KEY,
    rule_id BIGINT REFERENCES workflow_rules(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL,
    operator VARCHAR(20) NOT NULL,
    value TEXT NOT NULL,
    condition_group INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to store rule actions
CREATE TABLE IF NOT EXISTS workflow_actions (
    id BIGSERIAL PRIMARY KEY,
    rule_id BIGINT REFERENCES workflow_rules(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL,
    action_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table to log rule executions
CREATE TABLE IF NOT EXISTS workflow_executions (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT,
    rule_id BIGINT REFERENCES workflow_rules(id),
    conditions_met BOOLEAN NOT NULL,
    action_taken VARCHAR(100),
    execution_data JSONB,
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

-- Sample conditions and actions for the rules
-- (Complete sample data included in the full schema file)
```

### Step 3: Verify Setup
After executing the SQL, run this command in your backend terminal:
```bash
node scripts/test-workflow-setup.js
```

You should see:
```
✅ Workflow tables found!
✅ All workflow tables are accessible!
🚀 Workflow Builder should now work properly!
```

## What This Fixes

✅ **Workflow Builder will load properly**  
✅ **You can create new rules**  
✅ **You can save rules**  
✅ **You can edit existing rules**  
✅ **You can delete rules**  
✅ **Sample rules will be available for testing**  

## Features Available After Setup

### 1. Rule Management
- Create workflow rules with conditions and actions
- Edit existing rules
- Enable/disable rules
- Set rule priorities
- Delete rules

### 2. Condition Builder
- Multiple field types (income, loan amount, employment status, etc.)
- Various operators (equals, greater than, less than, contains, etc.)
- Complex condition groups

### 3. Action Configuration
- Update application status
- Set priority levels
- Assign reviewers
- Send notifications
- Calculate scores

### 4. Sample Rules Included
- **High Income Auto Approval**: Auto-approve high-income, low-risk applications
- **Low Risk Business Loan**: Fast-track small business loans for employed applicants
- **High Risk Rejection**: Automatically reject high debt-to-income ratio applications

## Troubleshooting

### If tables still don't work:
1. Check your Supabase project is selected correctly
2. Ensure you have admin permissions
3. Verify the SQL executed without errors
4. Check the Supabase logs for any issues

### If you get permission errors:
1. Make sure your `SUPABASE_SERVICE_ROLE_KEY` is set correctly in `.env`
2. Verify your Supabase URL is correct
3. Check that RLS (Row Level Security) policies allow your operations

## Next Steps

Once the tables are created:
1. Restart your backend server
2. Refresh the Workflow Builder page
3. You should see the sample rules
4. Try creating a new rule to test functionality

---

**Need help?** The complete SQL schema is available in `/scripts/workflow-complete-schema.sql`