const { supabase } = require('../config/supabase');
const bcrypt = require('bcryptjs');

// SQL statements to create all tables
const createTablesSQL = [
  // Users table for staff authentication
  `CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'staff',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );`,
  
  // Applications table for loan applications
  `CREATE TABLE IF NOT EXISTS applications (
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
  );`,
  
  // Decisions table for scoring results and final decisions
  `CREATE TABLE IF NOT EXISTS decisions (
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
  );`,
  
  // Products table for loan products catalog
  `CREATE TABLE IF NOT EXISTS products (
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
  );`,
  
  // Logs table for audit trail and explainability
  `CREATE TABLE IF NOT EXISTS logs (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT REFERENCES applications(id),
    user_id BIGINT REFERENCES users(id),
    action TEXT NOT NULL,
    details TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );`,
  
  // Audit logs table for comprehensive system auditing
  `CREATE TABLE IF NOT EXISTS audit_logs (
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
  );`,
  
  // Disbursements table for tracking payouts
  `CREATE TABLE IF NOT EXISTS disbursements (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL REFERENCES applications(id),
    decision_id BIGINT NOT NULL REFERENCES decisions(id),
    product_id BIGINT NOT NULL REFERENCES products(id),
    amount DECIMAL NOT NULL,
    status TEXT DEFAULT 'simulated',
    disbursed_by BIGINT REFERENCES users(id),
    disbursed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );`
];

async function createTables() {
  console.log('Creating tables in Supabase...');
  
  for (let i = 0; i < createTablesSQL.length; i++) {
    const sql = createTablesSQL[i];
    console.log(`Creating table ${i + 1}/${createTablesSQL.length}...`);
    
    try {
      const { data, error } = await supabase.rpc('exec_sql', { sql });
      
      if (error) {
        console.error(`Error creating table ${i + 1}:`, error);
        // Try alternative method using raw SQL
        const { data: altData, error: altError } = await supabase
          .from('_supabase_migrations')
          .select('*')
          .limit(1);
        
        if (altError) {
          console.log('Using direct SQL execution...');
          // This will require manual execution in Supabase dashboard
          console.log('Please execute this SQL in your Supabase SQL editor:');
          console.log(sql);
        }
      } else {
        console.log(`Table ${i + 1} created successfully`);
      }
    } catch (err) {
      console.error(`Exception creating table ${i + 1}:`, err.message);
      console.log('Please execute this SQL manually in Supabase:');
      console.log(sql);
    }
  }
  
  console.log('Table creation process completed');
}

async function seedData() {
  console.log('Seeding initial data...');
  
  try {
    // Check if admin user already exists
    const { data: existingUsers, error: userCheckError } = await supabase
      .from('users')
      .select('id')
      .eq('email', 'admin@zinduka.com')
      .limit(1);

    if (userCheckError) {
      console.error('Error checking existing users:', userCheckError);
      return;
    }

    if (!existingUsers || existingUsers.length === 0) {
      // Create admin user
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const staffPassword = await bcrypt.hash('staff123', 10);
      
      const { error: userError } = await supabase
        .from('users')
        .insert([
          {
            email: 'admin@zinduka.com',
            password: hashedPassword,
            name: 'System Administrator',
            role: 'admin'
          },
          {
            email: 'staff@zinduka.com',
            password: staffPassword,
            name: 'Staff Member',
            role: 'staff'
          }
        ]);

      if (userError) {
        console.error('Error seeding users:', userError);
      } else {
        console.log('Default users created successfully');
      }
    } else {
      console.log('Users already exist, skipping user creation');
    }

    // Check if products already exist
    const { data: existingProducts, error: productCheckError } = await supabase
      .from('products')
      .select('id')
      .limit(1);

    if (productCheckError) {
      console.error('Error checking existing products:', productCheckError);
      return;
    }

    if (!existingProducts || existingProducts.length === 0) {
      // Create default products
      const { error: productError } = await supabase
        .from('products')
        .insert([
          {
            name: 'Personal Loan',
            type: 'personal_loan',
            description: 'Unsecured personal loan for various purposes',
            min_amount: 10000,
            max_amount: 500000,
            min_score_required: 60,
            max_score_required: 100,
            interest_rate: 15.5,
            term_months: 24,
            eligibility_rules: JSON.stringify({
              min_income: 30000,
              employment_duration: 6,
              max_debt_ratio: 0.4
            })
          },
          {
            name: 'Business Loan',
            type: 'business_loan',
            description: 'Loan for business expansion and working capital',
            min_amount: 50000,
            max_amount: 2000000,
            min_score_required: 70,
            max_score_required: 100,
            interest_rate: 12.5,
            term_months: 36,
            eligibility_rules: JSON.stringify({
              min_income: 100000,
              employment_duration: 12,
              max_debt_ratio: 0.5
            })
          },
          {
            name: 'Emergency Loan',
            type: 'emergency_loan',
            description: 'Quick loan for emergency situations',
            min_amount: 5000,
            max_amount: 100000,
            min_score_required: 40,
            max_score_required: 100,
            interest_rate: 18.0,
            term_months: 12,
            eligibility_rules: JSON.stringify({
              min_income: 20000,
              employment_duration: 3,
              max_debt_ratio: 0.6
            })
          }
        ]);

      if (productError) {
        console.error('Error seeding products:', productError);
      } else {
        console.log('Default products created successfully');
      }
    } else {
      console.log('Products already exist, skipping product creation');
    }

    console.log('Data seeding completed successfully');
  } catch (error) {
    console.error('Error seeding data:', error);
  }
}

async function migrate() {
  try {
    console.log('Starting Supabase migration...');
    await createTables();
    await seedData();
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run migration if this script is executed directly
if (require.main === module) {
  migrate();
}

module.exports = { migrate, createTables, seedData };