const { supabase } = require('../config/supabase');

async function createBasicTables() {
  try {
    console.log('🚀 Creating basic tables for testing...');
    
    // Test if we can create a simple products table
    console.log('Creating products table...');
    
    // First, let's try to insert a test record to see if table exists
    const { data: testData, error: testError } = await supabase
      .from('products')
      .select('id')
      .limit(1);
    
    if (testError && testError.code === 'PGRST205') {
      console.log('❌ Products table does not exist in Supabase.');
      console.log('\n📋 Manual Setup Required:');
      console.log('\n1. Go to your Supabase Dashboard: https://supabase.com/dashboard');
      console.log('2. Select your project');
      console.log('3. Go to SQL Editor');
      console.log('4. Copy and paste the following SQL:');
      console.log('\n--- COPY FROM HERE ---');
      console.log(`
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
`);
      console.log('--- COPY UNTIL HERE ---');
      console.log('\n5. Click "Run" to execute the SQL');
      console.log('6. After successful execution, test the API again');
      
    } else if (testError) {
      console.error('❌ Unexpected error:', testError);
    } else {
      console.log('✅ Products table exists and is accessible!');
      console.log('📊 Found', testData?.length || 0, 'products in the table');
      
      // Test a simple query
      const { data: products, error: queryError } = await supabase
        .from('products')
        .select('id, name, type')
        .limit(5);
        
      if (queryError) {
        console.error('❌ Error querying products:', queryError);
      } else {
        console.log('✅ Successfully queried products:');
        products.forEach(product => {
          console.log(`  - ${product.name} (${product.type})`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run if called directly
if (require.main === module) {
  createBasicTables();
}

module.exports = { createBasicTables };