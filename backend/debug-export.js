const { auditLogger } = require('./middleware/auditLogger');
const { initializeDatabase } = require('./config/database');

// Set test environment
process.env.DB_PATH = ':memory:debug';
process.env.JWT_SECRET = 'test-secret-key';

async function debugExport() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    
    console.log('Testing getLogs...');
    const result = await auditLogger.getLogs({ limit: 10 });
    console.log('getLogs result:', result);
    
    console.log('Testing exportToCsv...');
    const csvData = await auditLogger.exportToCsv({ logs: result.logs });
    console.log('CSV data length:', csvData.length);
    console.log('CSV preview:', csvData.substring(0, 200));
    
    console.log('Export test completed successfully!');
  } catch (error) {
    console.error('Error in debug export:', error);
    console.error('Error stack:', error.stack);
  }
}

debugExport();