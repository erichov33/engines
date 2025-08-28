const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configuration
const API_BASE_URL = 'http://localhost:5001/api';
const TEST_TIMEOUT = 30000;

// Test data for different scenarios
const testScenarios = {
  excellent: {
    name: 'Excellent Credit Profile',
    application: {
      full_name: 'Alice Johnson',
      id_number: `ID${Math.random().toString(36).substr(2, 8)}`,
      email: `alice.johnson.${Date.now()}@email.com`,
      phone: '1234567890',
      employment_type: 'employed',
      monthly_income: 10000,
      loan_amount: 250000,
      loan_purpose: 'Home purchase',
      date_of_birth: '1985-06-15',
      product_type: 'personal_loan',
      employer_name: 'Tech Corp Inc',
      existing_loans: 'None'
    },
    transactions: [
      // High income transactions
      { amount: 8000, date: '2024-01-15', description: 'Salary', category: 'income' },
      { amount: 8000, date: '2024-02-15', description: 'Salary', category: 'income' },
      { amount: 8000, date: '2024-03-15', description: 'Salary', category: 'income' },
      { amount: 1000, date: '2024-01-20', description: 'Bonus', category: 'income' },
      
      // Reasonable expenses
      { amount: -2500, date: '2024-01-01', description: 'Rent', category: 'housing' },
      { amount: -2500, date: '2024-02-01', description: 'Rent', category: 'housing' },
      { amount: -2500, date: '2024-03-01', description: 'Rent', category: 'housing' },
      { amount: -800, date: '2024-01-05', description: 'Groceries', category: 'food' },
      { amount: -800, date: '2024-02-05', description: 'Groceries', category: 'food' },
      { amount: -800, date: '2024-03-05', description: 'Groceries', category: 'food' },
      { amount: -400, date: '2024-01-10', description: 'Utilities', category: 'utilities' },
      { amount: -400, date: '2024-02-10', description: 'Utilities', category: 'utilities' },
      { amount: -400, date: '2024-03-10', description: 'Utilities', category: 'utilities' }
    ]
  },
  
  moderate: {
    name: 'Moderate Credit Profile',
    application: {
      full_name: 'Bob Smith',
      id_number: `ID${Math.random().toString(36).substr(2, 8)}`,
      email: `bob.smith.${Date.now()}@email.com`,
      phone: '9876543210',
      employment_type: 'employed',
      monthly_income: 7000,
      loan_amount: 300000,
      loan_purpose: 'Business expansion',
      date_of_birth: '1980-03-22',
      product_type: 'business_loan',
      employer_name: 'Manufacturing Co',
      existing_loans: 'Car loan: $25,000'
    },
    transactions: [
      // Moderate income
      { amount: 5500, date: '2024-01-15', description: 'Salary', category: 'income' },
      { amount: 5500, date: '2024-02-15', description: 'Salary', category: 'income' },
      { amount: 5500, date: '2024-03-15', description: 'Salary', category: 'income' },
      
      // Higher expenses
      { amount: -2200, date: '2024-01-01', description: 'Rent', category: 'housing' },
      { amount: -2200, date: '2024-02-01', description: 'Rent', category: 'housing' },
      { amount: -2200, date: '2024-03-01', description: 'Rent', category: 'housing' },
      { amount: -900, date: '2024-01-05', description: 'Groceries', category: 'food' },
      { amount: -900, date: '2024-02-05', description: 'Groceries', category: 'food' },
      { amount: -900, date: '2024-03-05', description: 'Groceries', category: 'food' },
      { amount: -500, date: '2024-01-10', description: 'Car Payment', category: 'transportation' },
      { amount: -500, date: '2024-02-10', description: 'Car Payment', category: 'transportation' },
      { amount: -500, date: '2024-03-10', description: 'Car Payment', category: 'transportation' },
      { amount: -300, date: '2024-01-12', description: 'Credit Card', category: 'debt' },
      { amount: -300, date: '2024-02-12', description: 'Credit Card', category: 'debt' },
      { amount: -300, date: '2024-03-12', description: 'Credit Card', category: 'debt' }
    ]
  },
  
  poor: {
    name: 'Poor Credit Profile',
    application: {
      full_name: 'Charlie Brown',
      id_number: `ID${Math.random().toString(36).substr(2, 8)}`,
      email: `charlie.brown.${Date.now()}@email.com`,
      phone: '5556667777',
      employment_type: 'self_employed',
      monthly_income: 5000,
      loan_amount: 400000,
      loan_purpose: 'Debt consolidation',
      date_of_birth: '1975-11-08',
      product_type: 'personal_loan',
      employer_name: 'Freelance Consulting',
      existing_loans: 'Multiple credit cards: $45,000'
    },
    transactions: [
      // Lower irregular income
      { amount: 4000, date: '2024-01-15', description: 'Contract Payment', category: 'income' },
      { amount: 3500, date: '2024-02-20', description: 'Contract Payment', category: 'income' },
      { amount: 4500, date: '2024-03-10', description: 'Contract Payment', category: 'income' },
      
      // High expenses relative to income
      { amount: -2800, date: '2024-01-01', description: 'Rent', category: 'housing' },
      { amount: -2800, date: '2024-02-01', description: 'Rent', category: 'housing' },
      { amount: -2800, date: '2024-03-01', description: 'Rent', category: 'housing' },
      { amount: -1200, date: '2024-01-05', description: 'Groceries & Dining', category: 'food' },
      { amount: -1200, date: '2024-02-05', description: 'Groceries & Dining', category: 'food' },
      { amount: -1200, date: '2024-03-05', description: 'Groceries & Dining', category: 'food' },
      { amount: -600, date: '2024-01-10', description: 'Car Payment', category: 'transportation' },
      { amount: -600, date: '2024-02-10', description: 'Car Payment', category: 'transportation' },
      { amount: -600, date: '2024-03-10', description: 'Car Payment', category: 'transportation' },
      { amount: -800, date: '2024-01-12', description: 'Credit Cards', category: 'debt' },
      { amount: -800, date: '2024-02-12', description: 'Credit Cards', category: 'debt' },
      { amount: -800, date: '2024-03-12', description: 'Credit Cards', category: 'debt' }
    ]
  }
};

// Helper functions
function logSection(title) {
  console.log('\n' + '='.repeat(60));
  console.log(`🧪 ${title}`);
  console.log('='.repeat(60));
}

function logSubSection(title) {
  console.log('\n' + '-'.repeat(40));
  console.log(`📋 ${title}`);
  console.log('-'.repeat(40));
}

function logSuccess(message) {
  console.log(`✅ ${message}`);
}

function logError(message) {
  console.log(`❌ ${message}`);
}

function logInfo(message) {
  console.log(`ℹ️  ${message}`);
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

function formatPercentage(value) {
  return `${(value * 100).toFixed(1)}%`;
}

// Test functions
async function testServerHealth() {
  logSubSection('Server Health Check');
  
  try {
    const response = await axios.get(`http://localhost:5001/health`, {
      timeout: 5000
    });
    
    if (response.status === 200) {
      logSuccess('Backend server is running and healthy');
      return true;
    } else {
      logError(`Server returned status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logError(`Server health check failed: ${error.message}`);
    logInfo('Make sure the backend server is running on port 5001');
    return false;
  }
}

async function createTestApplication(scenario) {
  logSubSection(`Creating Application: ${scenario.name}`);
  
  try {
    const response = await axios.post(`${API_BASE_URL}/applications`, scenario.application, {
      timeout: TEST_TIMEOUT
    });
    
    if (response.status === 201 && (response.data.application || response.data.applicationId)) {
      const appId = response.data.application?.id || response.data.applicationId;
      logSuccess(`Application created successfully (ID: ${appId})`);
      logInfo(`Customer: ${scenario.application.full_name}`);
      logInfo(`Loan Amount: ${formatCurrency(scenario.application.loan_amount)}`);
      logInfo(`Monthly Income: ${formatCurrency(scenario.application.monthly_income)}`);
      return appId;
    } else {
      logError(`Failed to create application - invalid response. Status: ${response.status}`);
      logError(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return null;
    }
  } catch (error) {
    logError(`Failed to create application: ${error.message}`);
    if (error.response) {
      logError(`Status: ${error.response.status}`);
      logError(`Response: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      logError(`Full error: ${error.toString()}`);
    }
    return null;
  }
}

async function uploadTransactions(applicationId, transactions) {
  logSubSection('Uploading Transaction Data');
  
  try {
    // Create a temporary CSV file
    const csvContent = [
      'date,amount,description,category',
      ...transactions.map(t => `${t.date},${t.amount},"${t.description}",${t.category}`)
    ].join('\n');
    
    const tempFile = path.join(__dirname, `temp_transactions_${applicationId}.csv`);
    fs.writeFileSync(tempFile, csvContent);
    
    const FormData = require('form-data');
    const form = new FormData();
    form.append('transactions', fs.createReadStream(tempFile));
    
    const response = await axios.post(
      `${API_BASE_URL}/applications/${applicationId}/transactions`,
      form,
      {
        headers: form.getHeaders(),
        timeout: TEST_TIMEOUT
      }
    );
    
    // Clean up temp file
    fs.unlinkSync(tempFile);
    
    if (response.status === 200) {
      logSuccess(`Uploaded ${transactions.length} transactions`);
      return true;
    } else {
      logError('Failed to upload transactions');
      return false;
    }
  } catch (error) {
    logError(`Failed to upload transactions: ${error.message}`);
    if (error.response) {
      logError(`Status: ${error.response.status}`);
      logError(`Response: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      logError(`Full error: ${error.toString()}`);
    }
    return false;
  }
}

async function testRiskScoring(applicationId) {
  logSubSection('Testing Risk Scoring');
  
  try {
    const response = await axios.post(
      `${API_BASE_URL}/workflows/risk-score/${applicationId}`,
      {},
      { timeout: TEST_TIMEOUT }
    );
    
    if (response.status === 200 && response.data.riskAssessment) {
      const assessment = response.data.riskAssessment;
      logSuccess('Risk assessment completed');
      logInfo(`Risk Score: ${assessment.score} (${assessment.tier})`);
      logInfo(`Credit Score Impact: ${assessment.metrics.credit_score}`);
      logInfo(`DTI Ratio: ${formatPercentage(assessment.metrics.debt_to_income)}`);
      return assessment;
    } else {
      logError('Risk scoring failed - invalid response');
      return null;
    }
  } catch (error) {
    logError(`Risk scoring failed: ${error.message}`);
    return null;
  }
}

async function testLiquidityScoring(applicationId) {
  logSubSection('Testing Liquidity Scoring');
  
  try {
    const response = await axios.post(
      `${API_BASE_URL}/workflows/liquidity-score/${applicationId}`,
      {},
      { timeout: TEST_TIMEOUT }
    );
    
    if (response.status === 200 && response.data.liquidityAssessment) {
      const assessment = response.data.liquidityAssessment;
      logSuccess('Liquidity assessment completed');
      logInfo(`Liquidity Score: ${assessment.score} (${assessment.tier})`);
      logInfo(`Cash Flow: ${formatCurrency(assessment.metrics.net_cash_flow)}`);
      logInfo(`Liquidity Ratio: ${assessment.metrics.liquidity_ratio.toFixed(2)}`);
      return assessment;
    } else {
      logError('Liquidity scoring failed - invalid response');
      return null;
    }
  } catch (error) {
    logError(`Liquidity scoring failed: ${error.message}`);
    return null;
  }
}

async function testAffordabilityScoring(applicationId) {
  logSubSection('Testing Affordability Scoring');
  
  try {
    const response = await axios.post(
      `${API_BASE_URL}/workflows/affordability-score/${applicationId}`,
      {},
      { timeout: TEST_TIMEOUT }
    );
    
    if (response.status === 200 && response.data.affordabilityAssessment) {
      const assessment = response.data.affordabilityAssessment;
      logSuccess('Affordability assessment completed');
      logInfo(`Affordability Score: ${assessment.score} (${assessment.tier})`);
      logInfo(`DSCR: ${assessment.metrics.dscr.toFixed(2)}`);
      logInfo(`LTI Ratio: ${formatPercentage(assessment.metrics.lti)}`);
      logInfo(`Monthly Payment: ${formatCurrency(assessment.metrics.monthly_loan_payment)}`);
      return assessment;
    } else {
      logError('Affordability scoring failed - invalid response');
      return null;
    }
  } catch (error) {
    logError(`Affordability scoring failed: ${error.message}`);
    return null;
  }
}

async function testComprehensiveAssessment(applicationId) {
  logSubSection('Testing Comprehensive Assessment');
  
  try {
    const response = await axios.post(
      `${API_BASE_URL}/workflows/comprehensive-assessment`,
      { applicationId },
      { timeout: TEST_TIMEOUT }
    );
    
    if (response.status === 200 && response.data) {
      const result = response.data;
      logSuccess('Comprehensive assessment completed');
      logInfo(`Overall Tier: ${result.overallTier}`);
      logInfo(`Combined Score: ${result.combinedScore}`);
      logInfo(`Recommendation: ${result.recommendation}`);
      
      if (result.reasoning) {
        logInfo(`Reasoning: ${result.reasoning}`);
      }
      
      return result;
    } else {
      logError('Comprehensive assessment failed - invalid response');
      return null;
    }
  } catch (error) {
    logError(`Comprehensive assessment failed: ${error.message}`);
    return null;
  }
}

async function testScenario(scenarioKey, scenario) {
  logSection(`Testing Scenario: ${scenario.name}`);
  
  const results = {
    scenario: scenarioKey,
    name: scenario.name,
    success: false,
    applicationId: null,
    assessments: {}
  };
  
  try {
    // 1. Create application
    const applicationId = await createTestApplication(scenario);
    if (!applicationId) {
      return results;
    }
    results.applicationId = applicationId;
    
    // 2. Upload transactions
    const transactionsUploaded = await uploadTransactions(applicationId, scenario.transactions);
    if (!transactionsUploaded) {
      return results;
    }
    
    // 3. Test individual scoring components
    const riskAssessment = await testRiskScoring(applicationId);
    const liquidityAssessment = await testLiquidityScoring(applicationId);
    const affordabilityAssessment = await testAffordabilityScoring(applicationId);
    
    if (!riskAssessment || !liquidityAssessment || !affordabilityAssessment) {
      logError('One or more individual assessments failed');
      return results;
    }
    
    results.assessments = {
      risk: riskAssessment,
      liquidity: liquidityAssessment,
      affordability: affordabilityAssessment
    };
    
    // 4. Test comprehensive assessment
    const comprehensiveResult = await testComprehensiveAssessment(applicationId);
    if (!comprehensiveResult) {
      return results;
    }
    
    results.assessments.comprehensive = comprehensiveResult;
    results.success = true;
    
    logSuccess(`Scenario '${scenario.name}' completed successfully!`);
    
  } catch (error) {
    logError(`Scenario failed with error: ${error.message}`);
  }
  
  return results;
}

async function generateTestReport(allResults) {
  logSection('End-to-End Test Report');
  
  const successfulTests = allResults.filter(r => r.success);
  const failedTests = allResults.filter(r => !r.success);
  
  console.log(`\n📊 Test Summary:`);
  console.log(`   Total Scenarios: ${allResults.length}`);
  console.log(`   ✅ Successful: ${successfulTests.length}`);
  console.log(`   ❌ Failed: ${failedTests.length}`);
  
  if (successfulTests.length > 0) {
    console.log(`\n🎯 Successful Test Results:`);
    successfulTests.forEach(result => {
      const comp = result.assessments.comprehensive;
      console.log(`\n   ${result.name}:`);
      console.log(`     • Overall Tier: ${comp.overallTier}`);
      console.log(`     • Combined Score: ${comp.combinedScore}`);
      console.log(`     • Risk: ${result.assessments.risk.score} (${result.assessments.risk.tier})`);
      console.log(`     • Liquidity: ${result.assessments.liquidity.score} (${result.assessments.liquidity.tier})`);
      console.log(`     • Affordability: ${result.assessments.affordability.score} (${result.assessments.affordability.tier})`);
      console.log(`     • Recommendation: ${comp.recommendation}`);
    });
  }
  
  if (failedTests.length > 0) {
    console.log(`\n❌ Failed Tests:`);
    failedTests.forEach(result => {
      console.log(`   • ${result.name}: Application ID ${result.applicationId || 'N/A'}`);
    });
  }
  
  console.log(`\n🚀 End-to-End Test Status: ${failedTests.length === 0 ? 'ALL PASSED ✅' : 'SOME FAILED ❌'}`);
  
  return failedTests.length === 0;
}

// Main test execution
async function runEndToEndTests() {
  console.log('🧪 Starting End-to-End Loan Application System Test');
  console.log('🕐 This may take a few minutes to complete...');
  
  // Check server health first
  const serverHealthy = await testServerHealth();
  if (!serverHealthy) {
    logError('Cannot proceed with tests - server is not healthy');
    process.exit(1);
  }
  
  const allResults = [];
  
  // Test each scenario
  for (const [key, scenario] of Object.entries(testScenarios)) {
    const result = await testScenario(key, scenario);
    allResults.push(result);
    
    // Add a small delay between tests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Generate final report
  const allTestsPassed = await generateTestReport(allResults);
  
  if (allTestsPassed) {
    console.log('\n🎉 All end-to-end tests passed! The loan application system is working correctly.');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some tests failed. Please check the logs above for details.');
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Run the tests
if (require.main === module) {
  runEndToEndTests().catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runEndToEndTests,
  testScenarios
};