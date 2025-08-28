-- Supabase Database Schema for Zinduka Loan Management System
-- Execute this entire script in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table for staff authentication
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'staff',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Applications table for loan applications
CREATE TABLE IF NOT EXISTS applications (
  id BIGSERIAL PRIMARY KEY,
  reference_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  employment_status TEXT,
  monthly_income DECIMAL,
  employment_duration INTEGER,
  bank_statements TEXT,
  requested_amount DECIMAL,
  loan_purpose TEXT,
  status TEXT DEFAULT 'pending_verification',
  verification_status TEXT DEFAULT 'pending',
  verification_notes TEXT,
  verified_by BIGINT REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  documents TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products table for loan products catalog
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  min_amount DECIMAL DEFAULT 0,
  max_amount DECIMAL,
  min_score_required DECIMAL DEFAULT 0,
  max_score_required DECIMAL DEFAULT 100,
  interest_rate DECIMAL,
  term_months INTEGER,
  eligibility_rules TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Decisions table for scoring results and final decisions
CREATE TABLE IF NOT EXISTS decisions (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications(id),
  automated_score DECIMAL,
  automated_decision TEXT,
  rules_triggered TEXT,
  recommended_products TEXT,
  final_decision TEXT,
  final_decision_reason TEXT,
  approved_amount DECIMAL,
  approved_products TEXT,
  processed_by BIGINT REFERENCES users(id),
  is_override BOOLEAN DEFAULT FALSE,
  override_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Logs table for audit trail and explainability
CREATE TABLE IF NOT EXISTS logs (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT REFERENCES applications(id),
  user_id BIGINT REFERENCES users(id),
  action TEXT NOT NULL,
  details TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit logs table for comprehensive system auditing
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  action TEXT NOT NULL,
  level TEXT NOT NULL,
  description TEXT,
  user_id BIGINT,
  username TEXT,
  user_name TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Disbursements table for tracking payouts
CREATE TABLE IF NOT EXISTS disbursements (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications(id),
  decision_id BIGINT NOT NULL REFERENCES decisions(id),
  product_id BIGINT NOT NULL REFERENCES products(id),
  amount DECIMAL NOT NULL,
  status TEXT DEFAULT 'simulated',
  disbursed_by BIGINT REFERENCES users(id),
  disbursed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default users (only if they don't exist)
INSERT INTO users (email, password, name, role)
SELECT 'admin@zinduka.com', crypt('admin123', gen_salt('bf')), 'System Administrator', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@zinduka.com');

INSERT INTO users (email, password, name, role)
SELECT 'staff@zinduka.com', crypt('staff123', gen_salt('bf')), 'Staff Member', 'staff'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'staff@zinduka.com');

-- Insert default products (only if they don't exist)
INSERT INTO products (name, type, description, min_amount, max_amount, min_score_required, max_score_required, interest_rate, term_months, eligibility_rules)
SELECT 'Personal Loan', 'personal_loan', 'Unsecured personal loan for various purposes', 10000, 500000, 60, 100, 15.5, 24, '{"min_income": 30000, "employment_duration": 6, "max_debt_ratio": 0.4}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Personal Loan');

INSERT INTO products (name, type, description, min_amount, max_amount, min_score_required, max_score_required, interest_rate, term_months, eligibility_rules)
SELECT 'Business Loan', 'business_loan', 'Loan for business expansion and working capital', 50000, 2000000, 70, 100, 12.5, 36, '{"min_income": 100000, "employment_duration": 12, "max_debt_ratio": 0.5}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Business Loan');

INSERT INTO products (name, type, description, min_amount, max_amount, min_score_required, max_score_required, interest_rate, term_months, eligibility_rules)
SELECT 'Emergency Loan', 'emergency_loan', 'Quick loan for emergency situations', 5000, 100000, 40, 100, 18.0, 12, '{"min_income": 20000, "employment_duration": 3, "max_debt_ratio": 0.6}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Emergency Loan');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_reference ON applications(reference_number);
CREATE INDEX IF NOT EXISTS idx_applications_customer_id ON applications(customer_id);
CREATE INDEX IF NOT EXISTS idx_decisions_application_id ON decisions(application_id);
CREATE INDEX IF NOT EXISTS idx_logs_application_id ON logs(application_id);
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_disbursements_application_id ON disbursements(application_id);

-- Enable Row Level Security (RLS) for better security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE disbursements ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users (service role can access all)
CREATE POLICY "Service role can access all users" ON users
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all applications" ON applications
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all decisions" ON decisions
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all products" ON products
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all logs" ON logs
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all audit_logs" ON audit_logs
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all disbursements" ON disbursements
  FOR ALL USING (auth.role() = 'service_role');

-- Create a function to verify bcrypt passwords
CREATE OR REPLACE FUNCTION verify_password(email_input TEXT, password_input TEXT)
RETURNS TABLE(user_id BIGINT, user_email TEXT, user_name TEXT, user_role TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT u.id, u.email, u.name, u.role
  FROM users u
  WHERE u.email = email_input
    AND u.password = crypt(password_input, u.password);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Success message
SELECT 'Supabase schema migration completed successfully!' AS status;