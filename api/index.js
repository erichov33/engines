const express = require('express');
const path = require('path');

// Import the backend app
let app;
try {
  app = require('../backend/server.js');
} catch (error) {
  console.error('Failed to import backend server:', error);
  // Create a minimal error handler
  app = express();
  app.use((req, res) => {
    res.status(500).json({ 
      error: 'Server initialization failed', 
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  });
}

// Initialize database based on environment
if (process.env.DB_PATH && process.env.DB_PATH.includes(':memory:')) {
  console.log('Using in-memory database for testing');
} else {
  console.log('Using Supabase database for production');
  console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? 'Set' : 'Missing');
  console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Set' : 'Missing');
}

// Export the handler
module.exports = (req, res) => {
  try {
    return app(req, res);
  } catch (error) {
    console.error('Function execution error:', error);
    return res.status(500).json({
      error: 'Function execution failed',
      details: error.message,
      timestamp: new Date().toISOString()
    });
  }
};