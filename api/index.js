const app = require('../backend/server');
const { initializeSupabase } = require('../backend/config/supabase');
const { initializeDatabase } = require('../backend/config/database');

// Initialize database connection for serverless
let isInitialized = false;

async function initializeIfNeeded() {
  if (!isInitialized) {
    try {
      // Use SQLite for test environment, Supabase for production
      if (process.env.DB_PATH && process.env.DB_PATH.includes(':memory:')) {
        await initializeDatabase();
        console.log('✅ SQLite database initialized for serverless');
      } else {
        await initializeSupabase();
        console.log('✅ Supabase database initialized for serverless');
      }
      isInitialized = true;
    } catch (error) {
      console.error('❌ Failed to initialize database for serverless:', error);
      throw error;
    }
  }
}

// Serverless function handler
module.exports = async (req, res) => {
  try {
    await initializeIfNeeded();
    return app(req, res);
  } catch (error) {
    console.error('Serverless function error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};