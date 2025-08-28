# Supabase Database Setup Guide

The backend is configured to use Supabase, but the database tables need to be created manually.

## Quick Setup Steps

### 1. Access Supabase Dashboard
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **SQL Editor**

### 2. Create Tables
Copy and paste the following SQL into the SQL Editor and click **Run**:

```sql
-- Create products table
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

-- Insert sample products
INSERT INTO products (name, type, description, min_amount, max_amount, min_score_required, max_score_required, interest_rate, term_months, eligibility_rules)
VALUES 
  ('Personal Loan', 'personal', 'Unsecured personal loan for various purposes', 10000, 500000, 60, 100, 15.5, 24, '{"min_income": 30000, "employment_duration": 6, "max_debt_ratio": 0.4}'),
  ('Business Loan', 'business', 'Loan for business expansion and working capital', 50000, 2000000, 70, 100, 12.5, 36, '{"min_income": 100000, "employment_duration": 12, "max_debt_ratio": 0.5}'),
  ('Emergency Loan', 'emergency', 'Quick loan for emergency situations', 5000, 100000, 40, 100, 18.0, 12, '{"min_income": 20000, "employment_duration": 3, "max_debt_ratio": 0.6}');

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'staff',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default admin user (password: admin123)
INSERT INTO users (email, password, name, role)
VALUES ('admin@example.com', '$2b$10$rQZ9vXqZ9vXqZ9vXqZ9vXO', 'Admin User', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Create applications table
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

-- Create decisions table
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

-- Create logs table
CREATE TABLE IF NOT EXISTS logs (
  id BIGSERIAL PRIMARY KEY,
  level TEXT NOT NULL,
  message TEXT NOT NULL,
  meta TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_values TEXT,
  new_values TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3. Verify Setup
After running the SQL, test the setup by running:
```bash
node scripts/test-db-connection.js
```

### 4. Test API Endpoints
Once tables are created, test the API:
```bash
curl http://localhost:5001/api/products
```

## Environment Variables
Make sure your `.env` file contains:
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

## Troubleshooting

### Common Issues:
1. **Table not found**: Ensure you've run the SQL in the correct Supabase project
2. **Permission denied**: Check that your API keys are correct
3. **Connection failed**: Verify your Supabase URL and keys

### Check Connection:
```bash
node scripts/test-db-connection.js
```

This will test the connection and show you exactly what's working and what isn't.