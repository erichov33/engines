const { auditLogger } = require('./middleware/auditLogger');

console.log('Environment variables:');
console.log('DB_PATH:', process.env.DB_PATH);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('JWT_SECRET:', process.env.JWT_SECRET);
console.log('');
console.log('isTestEnvironment():', auditLogger.isTestEnvironment());
console.log('DB_PATH includes :memory::', process.env.DB_PATH && process.env.DB_PATH.includes(':memory:'));

// Test the database connection
const { initializeDatabase, getDatabase } = require('./config/database');

async function testDatabase() {
  try {
    await initializeDatabase();
    const db = getDatabase();
    console.log('Database type:', db.constructor.name);
    console.log('Database connected successfully');
    
    // Test if audit_logs table exists
    db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='audit_logs'", (err, rows) => {
      if (err) {
        console.error('Error checking audit_logs table:', err.message);
      } else {
        console.log('audit_logs table exists:', rows.length > 0);
        if (rows.length > 0) {
          // Check table schema
          db.all("PRAGMA table_info(audit_logs)", (err, columns) => {
            if (err) {
              console.error('Error getting table schema:', err.message);
            } else {
              console.log('audit_logs columns:', columns.map(col => col.name));
            }
          });
        }
      }
    });
  } catch (error) {
    console.error('Database connection error:', error.message);
  }
}

testDatabase();