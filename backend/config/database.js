const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../database.sqlite');

let db;

// Initialize database connection
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    // Close existing connection if any
    if (db) {
      db.close(() => {
        db = null;
        createNewDatabase(resolve, reject);
      });
    } else {
      createNewDatabase(resolve, reject);
    }
  });
}

function createNewDatabase(resolve, reject) {
  db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
      console.error('Error opening database:', err);
      reject(err);
    } else {
      console.log('Connected to SQLite database');
      createTables()
        .then(() => seedData())
        .then(() => resolve())
        .catch(reject);
    }
  });
}

// Create all required tables
function createTables() {
  return new Promise((resolve, reject) => {
    const tables = [
      // Users table for staff authentication
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT DEFAULT 'staff',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Applications table for loan applications
      `CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reference_number TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_id TEXT NOT NULL,
        customer_email TEXT,
        customer_phone TEXT,
        employment_status TEXT,
        monthly_income REAL,
        employment_duration INTEGER,
        bank_statements TEXT,
        requested_amount REAL,
        loan_purpose TEXT,
        status TEXT DEFAULT 'pending_verification',
        verification_status TEXT DEFAULT 'pending',
        verification_notes TEXT,
        verified_by INTEGER,
        verified_at DATETIME,
        documents TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (verified_by) REFERENCES users(id)
      )`,
      
      // Decisions table for scoring results and final decisions
      `CREATE TABLE IF NOT EXISTS decisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        application_id INTEGER NOT NULL,
        automated_score REAL,
        automated_decision TEXT,
        rules_triggered TEXT,
        recommended_products TEXT,
        final_decision TEXT,
        final_decision_reason TEXT,
        approved_amount REAL,
        approved_products TEXT,
        processed_by INTEGER,
        is_override BOOLEAN DEFAULT FALSE,
        override_reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (application_id) REFERENCES applications(id),
        FOREIGN KEY (processed_by) REFERENCES users(id)
      )`,
      
      // Products table for loan products catalog
      `CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        description TEXT,
        min_amount REAL DEFAULT 0,
        max_amount REAL,
        min_score_required REAL DEFAULT 0,
        max_score_required REAL DEFAULT 100,
        interest_rate REAL,
        term_months INTEGER,
        eligibility_rules TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Logs table for audit trail and explainability
      `CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        application_id INTEGER,
        user_id INTEGER,
        action TEXT NOT NULL,
        details TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (application_id) REFERENCES applications(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`,
      
      // Audit logs table for comprehensive system auditing
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        action TEXT NOT NULL,
        level TEXT NOT NULL,
        description TEXT,
        user_id INTEGER,
        username TEXT,
        user_name TEXT,
        ip_address TEXT,
        user_agent TEXT,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Disbursements table for tracking payouts
      `CREATE TABLE IF NOT EXISTS disbursements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        application_id INTEGER NOT NULL,
        decision_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        status TEXT DEFAULT 'simulated',
        disbursed_by INTEGER,
        disbursed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (application_id) REFERENCES applications(id),
        FOREIGN KEY (decision_id) REFERENCES decisions(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (disbursed_by) REFERENCES users(id)
      )`
    ];

    let completed = 0;
    tables.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          console.error(`Error creating table ${index}:`, err);
          reject(err);
        } else {
          completed++;
          if (completed === tables.length) {
            console.log('All tables created successfully');
            resolve();
          }
        }
      });
    });
  });
}

// Seed initial data
async function seedData() {
  try {
    // Skip seeding for test databases
    if (DB_PATH.includes(':memory:')) {
      console.log('Skipping seed data for test database');
      return;
    }
    
    // Create default admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    db.run(
      `INSERT OR IGNORE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)`,
      ['admin@zinduka.com', hashedPassword, 'System Admin', 'admin']
    );
    
    // Create default staff users
    const staffPassword = await bcrypt.hash('staff123', 10);
    
    db.run(
      `INSERT OR IGNORE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)`,
      ['underwriter@zinduka.com', staffPassword, 'Lead Underwriter', 'staff']
    );
    
    db.run(
      `INSERT OR IGNORE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)`,
      ['processor@zinduka.com', staffPassword, 'Loan Processor', 'staff']
    );
    
    // Seed products
    const products = [
      {
        name: 'Airtime Advance',
        type: 'airtime',
        description: 'Quick airtime advance for mobile users',
        min_amount: 10,
        max_amount: 500,
        min_score_required: 0,
        max_score_required: 40,
        interest_rate: 5.0,
        term_months: 1,
        eligibility_rules: JSON.stringify([
          { rule: 'min_income', value: 0, description: 'No minimum income required' },
          { rule: 'max_score', value: 40, description: 'Score must be 40 or below' }
        ])
      },
      {
        name: 'Cash Loan',
        type: 'cash',
        description: 'Personal cash loan for various needs',
        min_amount: 1000,
        max_amount: 50000,
        min_score_required: 70,
        max_score_required: 100,
        interest_rate: 12.0,
        term_months: 12,
        eligibility_rules: JSON.stringify([
          { rule: 'min_income', value: 30000, description: 'Minimum monthly income of 30,000' },
          { rule: 'min_score', value: 70, description: 'Score must be 70 or above' },
          { rule: 'employment_duration', value: 6, description: 'Minimum 6 months employment' }
        ])
      },
      {
        name: 'Device Finance',
        type: 'device',
        description: 'Financing for smartphones and devices',
        min_amount: 5000,
        max_amount: 100000,
        min_score_required: 60,
        max_score_required: 100,
        interest_rate: 15.0,
        term_months: 24,
        eligibility_rules: JSON.stringify([
          { rule: 'min_income', value: 25000, description: 'Minimum monthly income of 25,000' },
          { rule: 'min_score', value: 60, description: 'Score must be 60 or above' },
          { rule: 'employment_duration', value: 3, description: 'Minimum 3 months employment' }
        ])
      },
      {
        name: 'BNPL Offer',
        type: 'bnpl',
        description: 'Buy Now Pay Later for online purchases',
        min_amount: 500,
        max_amount: 20000,
        min_score_required: 40,
        max_score_required: 80,
        interest_rate: 8.0,
        term_months: 3,
        eligibility_rules: JSON.stringify([
          { rule: 'min_income', value: 15000, description: 'Minimum monthly income of 15,000' },
          { rule: 'score_range', min: 40, max: 80, description: 'Score must be between 40-80' }
        ])
      }
    ];
    
    products.forEach(product => {
      db.run(
        `INSERT OR IGNORE INTO products (name, type, description, min_amount, max_amount, min_score_required, max_score_required, interest_rate, term_months, eligibility_rules) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [product.name, product.type, product.description, product.min_amount, product.max_amount, 
         product.min_score_required, product.max_score_required, product.interest_rate, product.term_months, product.eligibility_rules]
      );
    });
    
    console.log('Initial data seeded successfully');
  } catch (error) {
    console.error('Error seeding data:', error);
  }
}

// Get database instance
function getDatabase() {
  return db;
}

// Close database connection
function closeDatabase() {
  return new Promise((resolve) => {
    if (db) {
      db.close((err) => {
        if (err) {
          console.error('Error closing database:', err);
        } else {
          console.log('Database connection closed');
        }
        db = null; // Reset the global db variable
        resolve();
      });
    } else {
      resolve();
    }
  });
}

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase
};