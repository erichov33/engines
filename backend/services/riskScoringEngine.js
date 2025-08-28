const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * Risk Scoring Engine for Financial Assessment
 * Implements comprehensive risk evaluation with detailed financial metrics
 */
class RiskScoringEngine {
  constructor() {
    // Risk Score Thresholds
    this.thresholds = {
      min_avg_balance: 5000,           // Minimum required average balance
      min_income_stability: 0.8,       // 80% - Income should not vary more than 20%
      max_overdraft_freq: 0.05,        // 5% - Maximum allowed overdraft frequency
      min_expense_coverage: 1.5        // Income should be at least 1.5x expenses
    };

    // Liquidity Score Thresholds
    this.liquidityThresholds = {
      min_net_cash_flow: 0,            // Requires positive net cash flow
      max_volatility: 0.3,             // Cash flow volatility should not exceed 30%
      min_liquidity_ratio: 1.0,        // Total inflows must at least equal total outflows
      min_days_of_cash: 30,            // Must maintain at least 30 days of cash on hand
      min_end_of_month_balance: 0      // End-of-month balance must remain positive
    };

    // Score tier definitions
    this.scoreTiers = {
      GREEN: { min: 80, max: 100, risk: 'Low', description: 'Low risk: Adequate cash reserves, stable income, and good expense coverage' },
      YELLOW: { min: 60, max: 79, risk: 'Medium', description: 'Medium risk: Some concerns with balance, income stability, or overdrafts' },
      RED: { min: 0, max: 59, risk: 'High', description: 'High risk: Significant issues with cash reserves, income, or overdrafts' }
    };

    // Liquidity Score tier definitions
    this.liquidityTiers = {
      GREEN: { min: 80, max: 100, meaning: 'Strong liquidity: Positive cash flow, low volatility, and ample reserves' },
      YELLOW: { min: 60, max: 79, meaning: 'Moderate liquidity: Some concerns with cash flow or reserves' },
      RED: { min: 0, max: 59, meaning: 'Poor liquidity: Significant issues with cash flow or reserves' }
    };

    // Affordability Score Thresholds
    this.affordabilityThresholds = {
      min_dscr: 1.0,                   // Minimum Debt Service Coverage Ratio
      max_lti: 0.5,                    // Maximum Loan-to-Income Ratio (50%)
      max_affordability_ratio: 0.3,    // Maximum Monthly Payment to Income Ratio (30%)
      min_savings_buffer_ratio: 3.0    // Minimum Savings Buffer (3 months of expenses)
    };

    // Affordability Score tier definitions
    this.affordabilityTiers = {
      GREEN: { min: 80, max: 100, meaning: 'Highly affordable: Strong income coverage, low loan burden, ample savings' },
      YELLOW: { min: 60, max: 79, meaning: 'Moderately affordable: Some concerns with loan burden or savings' },
      RED: { min: 0, max: 59, meaning: 'Low affordability: Significant issues with loan burden or savings' }
    };
  }

  /**
   * Calculate financial metrics from transaction data
   * @param {Array} transactions - Array of transaction objects
   * @returns {Object} Calculated financial metrics
   */
  calculateFinancialMetrics(transactions) {
    if (!transactions || transactions.length === 0) {
      return {
        avg_account_balance: 0,
        min_balance: 0,
        balance_volatility: 0,
        monthly_income: 0,
        income_volatility: 0,
        monthly_expenses: 0,
        expense_coverage_ratio: 0,
        overdraft_frequency: 0
      };
    }

    // Sort transactions by date
    const sortedTransactions = transactions.sort((a, b) => new Date(a.transaction_date || a.date) - new Date(b.transaction_date || b.date));
    
    // Calculate running balances
    let runningBalance = 0;
    const balances = [];
    const incomeTransactions = [];
    const expenseTransactions = [];
    let overdraftCount = 0;

    sortedTransactions.forEach(transaction => {
      const amount = parseFloat(transaction.amount) || 0;
      runningBalance += amount;
      balances.push(runningBalance);

      // Categorize transactions
      if (amount > 0) {
        incomeTransactions.push(transaction);
      } else {
        expenseTransactions.push(transaction);
      }

      // Count overdrafts
      if (runningBalance < 0) {
        overdraftCount++;
      }
    });

    // Calculate average account balance
    const avg_account_balance = balances.reduce((sum, balance) => sum + balance, 0) / balances.length;

    // Calculate minimum balance
    const min_balance = Math.min(...balances);

    // Calculate balance volatility (standard deviation)
    const balanceMean = avg_account_balance;
    const balanceVariance = balances.reduce((sum, balance) => sum + Math.pow(balance - balanceMean, 2), 0) / balances.length;
    const balance_volatility = Math.sqrt(balanceVariance);

    // Calculate monthly income and expenses
    const monthlyData = this.groupTransactionsByMonth(incomeTransactions, expenseTransactions);
    const monthlyIncomes = monthlyData.map(month => month.income);
    const monthlyExpenses = monthlyData.map(month => Math.abs(month.expenses));

    const monthly_income = monthlyIncomes.length > 0 ? monthlyIncomes.reduce((sum, income) => sum + income, 0) / monthlyIncomes.length : 0;
    const monthly_expenses = monthlyExpenses.length > 0 ? monthlyExpenses.reduce((sum, expense) => sum + expense, 0) / monthlyExpenses.length : 0;

    // Calculate income volatility (coefficient of variation)
    const incomeMean = monthly_income;
    const incomeVariance = monthlyIncomes.reduce((sum, income) => sum + Math.pow(income - incomeMean, 2), 0) / monthlyIncomes.length;
    const income_volatility = incomeMean > 0 ? Math.sqrt(incomeVariance) / incomeMean : 0;

    // Calculate expense coverage ratio
    const expense_coverage_ratio = monthly_expenses > 0 ? monthly_income / monthly_expenses : 0;

    // Calculate overdraft frequency
    const overdraft_frequency = transactions.length > 0 ? overdraftCount / transactions.length : 0;

    return {
      avg_account_balance,
      min_balance,
      balance_volatility,
      monthly_income,
      income_volatility,
      monthly_expenses,
      expense_coverage_ratio,
      overdraft_frequency
    };
  }

  /**
   * Calculate liquidity metrics from transaction data
   * @param {Array} transactions - Transaction history
   * @returns {Object} Liquidity metrics
   */
  calculateLiquidityMetrics(transactions) {
    if (!transactions || transactions.length === 0) {
      return {
        net_cash_flow: 0,
        cash_flow_volatility: 1,
        liquidity_ratio: 0,
        days_of_cash: 0,
        min_end_of_month_balance: 0,
        disposable_monthly_income: 0
      };
    }

    // Separate income and expense transactions
    const incomeTransactions = transactions.filter(t => t.amount > 0);
    const expenseTransactions = transactions.filter(t => t.amount < 0);

    // Calculate total inflows and outflows
    const totalInflows = incomeTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const totalOutflows = expenseTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

    // Net cash flow
    const net_cash_flow = totalInflows - totalOutflows;

    // Liquidity ratio
    const liquidity_ratio = totalOutflows > 0 ? totalInflows / totalOutflows : totalInflows > 0 ? 999 : 0;

    // Group transactions by month for volatility and balance analysis
    const monthlyData = this.groupTransactionsByMonth(incomeTransactions, expenseTransactions);
    const monthlyNetFlows = Object.values(monthlyData).map(month => month.income - month.expenses);

    // Cash flow volatility (coefficient of variation)
    let cash_flow_volatility = 0;
    if (monthlyNetFlows.length > 1) {
      const avgNetFlow = monthlyNetFlows.reduce((sum, flow) => sum + flow, 0) / monthlyNetFlows.length;
      const variance = monthlyNetFlows.reduce((sum, flow) => sum + Math.pow(flow - avgNetFlow, 2), 0) / monthlyNetFlows.length;
      const stdDev = Math.sqrt(variance);
      cash_flow_volatility = avgNetFlow !== 0 ? Math.abs(stdDev / avgNetFlow) : 1;
    }

    // Calculate end-of-month balances (assuming starting balance of 0 for simplicity)
    const endOfMonthBalances = [];
    let runningBalance = 0;
    Object.values(monthlyData).forEach(month => {
      runningBalance += (month.income - month.expenses);
      endOfMonthBalances.push(runningBalance);
    });

    const min_end_of_month_balance = endOfMonthBalances.length > 0 ? Math.min(...endOfMonthBalances) : 0;

    // Calculate average daily expenses for days of cash calculation
    const totalDays = Math.max(1, Math.ceil((new Date() - new Date(transactions[0]?.date || new Date())) / (1000 * 60 * 60 * 24)));
    const avgDailyExpenses = totalOutflows / totalDays;
    
    // Days of cash (current balance divided by average daily expenses)
    // For this calculation, we'll use the final end-of-month balance as current cash
    const currentCash = endOfMonthBalances.length > 0 ? endOfMonthBalances[endOfMonthBalances.length - 1] : 0;
    const days_of_cash = avgDailyExpenses > 0 ? Math.max(0, currentCash / avgDailyExpenses) : 0;

    // Disposable monthly income (average monthly net flow)
    const disposable_monthly_income = monthlyNetFlows.length > 0 ? 
      monthlyNetFlows.reduce((sum, flow) => sum + flow, 0) / monthlyNetFlows.length : 0;

    return {
      net_cash_flow,
      cash_flow_volatility,
      liquidity_ratio,
      days_of_cash,
      min_end_of_month_balance,
      disposable_monthly_income
    };
  }

  /**
   * Group transactions by month for analysis
   * @param {Array} incomeTransactions - Income transactions
   * @param {Array} expenseTransactions - Expense transactions
   * @returns {Object} Monthly grouped data
   */
  groupTransactionsByMonth(incomeTransactions, expenseTransactions) {
    const monthlyData = new Map();

    // Process income transactions
    incomeTransactions.forEach(transaction => {
      const date = new Date(transaction.transaction_date || transaction.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      
      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, { income: 0, expenses: 0 });
      }
      
      monthlyData.get(monthKey).income += parseFloat(transaction.amount) || 0;
    });

    // Process expense transactions
    expenseTransactions.forEach(transaction => {
      const date = new Date(transaction.transaction_date || transaction.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      
      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, { income: 0, expenses: 0 });
      }
      
      monthlyData.get(monthKey).expenses += parseFloat(transaction.amount) || 0;
    });

    return Array.from(monthlyData.values());
  }

  /**
   * Calculate affordability metrics from transaction data and application details
   * @param {Array} transactions - Array of transaction objects
   * @param {Object} application - Application data with loan details
   * @returns {Object} Calculated affordability metrics
   */
  calculateAffordabilityMetrics(transactions, application) {
    if (!transactions || transactions.length === 0 || !application) {
      return {
        disposable_monthly_income: 0,
        monthly_loan_payment: 0,
        dscr: 0,
        lti: 0,
        affordability_ratio: 0,
        savings_buffer_ratio: 0
      };
    }

    // Separate income and expense transactions
    const incomeTransactions = transactions.filter(t => parseFloat(t.amount) > 0);
    const expenseTransactions = transactions.filter(t => parseFloat(t.amount) < 0);

    // Calculate monthly income and expenses
    const monthlyData = this.groupTransactionsByMonth(incomeTransactions, expenseTransactions);
    const monthlyEntries = Array.from(monthlyData.values());
    
    if (monthlyEntries.length === 0) {
      return {
        disposable_monthly_income: 0,
        monthly_loan_payment: 0,
        dscr: 0,
        lti: 0,
        affordability_ratio: 0,
        savings_buffer_ratio: 0
      };
    }

    // Calculate average monthly income and expenses
    const avgMonthlyIncome = monthlyEntries.reduce((sum, month) => sum + month.income, 0) / monthlyEntries.length;
    const avgMonthlyExpenses = monthlyEntries.reduce((sum, month) => sum + Math.abs(month.expenses), 0) / monthlyEntries.length;
    
    // Calculate disposable monthly income (income after expenses)
    const disposable_monthly_income = Math.max(0, avgMonthlyIncome - avgMonthlyExpenses);
    
    // Get loan details from application
    const loanAmount = parseFloat(application.loan_amount) || 0;
    const loanTermMonths = parseInt(application.loan_term_months) || 12;
    const interestRate = parseFloat(application.interest_rate) || 0.05; // Default 5% if not provided
    
    // Calculate monthly loan payment using standard loan formula
    // PMT = P * [r(1+r)^n] / [(1+r)^n - 1]
    let monthly_loan_payment = 0;
    if (loanAmount > 0 && loanTermMonths > 0) {
      const monthlyRate = interestRate / 12;
      if (monthlyRate > 0) {
        const factor = Math.pow(1 + monthlyRate, loanTermMonths);
        monthly_loan_payment = loanAmount * (monthlyRate * factor) / (factor - 1);
      } else {
        monthly_loan_payment = loanAmount / loanTermMonths; // No interest case
      }
    }
    
    // Calculate annual income
    const annualIncome = avgMonthlyIncome * 12;
    
    // Calculate DSCR (Debt Service Coverage Ratio)
    // DSCR = Monthly Income / Monthly Loan Payment
    const dscr = monthly_loan_payment > 0 ? avgMonthlyIncome / monthly_loan_payment : 0;
    
    // Calculate LTI (Loan-to-Income Ratio)
    // LTI = Loan Amount / Annual Income
    const lti = annualIncome > 0 ? loanAmount / annualIncome : 0;
    
    // Calculate Affordability Ratio (Monthly Payment to Income Ratio)
    // Affordability Ratio = Monthly Loan Payment / Monthly Income
    const affordability_ratio = avgMonthlyIncome > 0 ? monthly_loan_payment / avgMonthlyIncome : 0;
    
    // Calculate current savings (assume latest balance represents savings)
    const balances = transactions.map(t => parseFloat(t.balance) || 0).filter(b => !isNaN(b));
    const currentSavings = balances.length > 0 ? Math.max(...balances) : 0;
    
    // Calculate Savings Buffer Ratio (Months of expenses covered by savings)
    // Savings Buffer Ratio = Current Savings / Average Monthly Expenses
    const savings_buffer_ratio = avgMonthlyExpenses > 0 ? currentSavings / avgMonthlyExpenses : 0;
    
    return {
      disposable_monthly_income,
      monthly_loan_payment,
      dscr,
      lti,
      affordability_ratio,
      savings_buffer_ratio
    };
  }

  /**
   * Evaluate risk score based on financial metrics
   * @param {Object} metrics - Calculated financial metrics
   * @returns {Object} Risk evaluation result
   */
  evaluateRiskScore(metrics) {
    let score = 0;
    const evaluations = [];
    const maxScore = 100;

    // 1. Average Balance Check (25 points)
    if (metrics.avg_account_balance >= this.thresholds.min_avg_balance) {
      const balanceScore = Math.min(25, (metrics.avg_account_balance / this.thresholds.min_avg_balance) * 15 + 10);
      score += balanceScore;
      evaluations.push({
        metric: 'avg_account_balance',
        value: metrics.avg_account_balance,
        threshold: this.thresholds.min_avg_balance,
        score: balanceScore,
        maxScore: 25,
        passed: true,
        explanation: `Average balance of ${metrics.avg_account_balance.toFixed(2)} meets minimum requirement`
      });
    } else {
      evaluations.push({
        metric: 'avg_account_balance',
        value: metrics.avg_account_balance,
        threshold: this.thresholds.min_avg_balance,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `Average balance of ${metrics.avg_account_balance.toFixed(2)} below minimum ${this.thresholds.min_avg_balance}`
      });
    }

    // 2. Income Stability Check (25 points)
    const incomeStability = 1 - metrics.income_volatility;
    if (incomeStability >= this.thresholds.min_income_stability) {
      const stabilityScore = Math.min(25, incomeStability * 25);
      score += stabilityScore;
      evaluations.push({
        metric: 'income_stability',
        value: incomeStability,
        threshold: this.thresholds.min_income_stability,
        score: stabilityScore,
        maxScore: 25,
        passed: true,
        explanation: `Income stability of ${(incomeStability * 100).toFixed(1)}% meets requirement`
      });
    } else {
      evaluations.push({
        metric: 'income_stability',
        value: incomeStability,
        threshold: this.thresholds.min_income_stability,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `Income stability of ${(incomeStability * 100).toFixed(1)}% below required ${(this.thresholds.min_income_stability * 100)}%`
      });
    }

    // 3. Overdraft Frequency Check (25 points)
    if (metrics.overdraft_frequency <= this.thresholds.max_overdraft_freq) {
      const overdraftScore = Math.max(0, 25 - (metrics.overdraft_frequency / this.thresholds.max_overdraft_freq) * 25);
      score += overdraftScore;
      evaluations.push({
        metric: 'overdraft_frequency',
        value: metrics.overdraft_frequency,
        threshold: this.thresholds.max_overdraft_freq,
        score: overdraftScore,
        maxScore: 25,
        passed: true,
        explanation: `Overdraft frequency of ${(metrics.overdraft_frequency * 100).toFixed(1)}% within acceptable range`
      });
    } else {
      evaluations.push({
        metric: 'overdraft_frequency',
        value: metrics.overdraft_frequency,
        threshold: this.thresholds.max_overdraft_freq,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `Overdraft frequency of ${(metrics.overdraft_frequency * 100).toFixed(1)}% exceeds maximum ${(this.thresholds.max_overdraft_freq * 100)}%`
      });
    }

    // 4. Expense Coverage Check (25 points)
    if (metrics.expense_coverage_ratio >= this.thresholds.min_expense_coverage) {
      const coverageScore = Math.min(25, (metrics.expense_coverage_ratio / this.thresholds.min_expense_coverage) * 15 + 10);
      score += coverageScore;
      evaluations.push({
        metric: 'expense_coverage_ratio',
        value: metrics.expense_coverage_ratio,
        threshold: this.thresholds.min_expense_coverage,
        score: coverageScore,
        maxScore: 25,
        passed: true,
        explanation: `Expense coverage ratio of ${metrics.expense_coverage_ratio.toFixed(2)} meets minimum requirement`
      });
    } else {
      evaluations.push({
        metric: 'expense_coverage_ratio',
        value: metrics.expense_coverage_ratio,
        threshold: this.thresholds.min_expense_coverage,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `Expense coverage ratio of ${metrics.expense_coverage_ratio.toFixed(2)} below minimum ${this.thresholds.min_expense_coverage}`
      });
    }

    // Determine risk tier
    const finalScore = Math.round(score);
    let tier = 'RED';
    let riskLevel = 'High';
    
    if (finalScore >= this.scoreTiers.GREEN.min) {
      tier = 'GREEN';
      riskLevel = 'Low';
    } else if (finalScore >= this.scoreTiers.YELLOW.min) {
      tier = 'YELLOW';
      riskLevel = 'Medium';
    }

    return {
      score: finalScore,
      maxScore,
      percentage: Math.round((finalScore / maxScore) * 100),
      tier,
      riskLevel,
      description: this.scoreTiers[tier].description,
      evaluations,
      metrics,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Evaluate liquidity score based on calculated metrics
   * @param {Object} metrics - Liquidity metrics
   * @returns {Object} Liquidity score evaluation
   */
  evaluateLiquidityScore(metrics) {
    let score = 0;
    const maxScore = 100;
    const evaluations = [];

    // 1. Net Cash Flow Check (20 points)
    if (metrics.net_cash_flow >= this.liquidityThresholds.min_net_cash_flow) {
      const cashFlowScore = Math.min(20, Math.max(0, (metrics.net_cash_flow / 1000) * 5 + 10));
      score += cashFlowScore;
      evaluations.push({
        metric: 'net_cash_flow',
        value: metrics.net_cash_flow,
        threshold: this.liquidityThresholds.min_net_cash_flow,
        score: cashFlowScore,
        maxScore: 20,
        passed: true,
        explanation: `Net cash flow of $${metrics.net_cash_flow.toFixed(2)} is positive, indicating healthy cash generation`
      });
    } else {
      evaluations.push({
        metric: 'net_cash_flow',
        value: metrics.net_cash_flow,
        threshold: this.liquidityThresholds.min_net_cash_flow,
        score: 0,
        maxScore: 20,
        passed: false,
        explanation: `Net cash flow of $${metrics.net_cash_flow.toFixed(2)} is negative, indicating cash flow issues`
      });
    }

    // 2. Cash Flow Volatility Check (20 points)
    if (metrics.cash_flow_volatility <= this.liquidityThresholds.max_volatility) {
      const volatilityScore = Math.max(0, 20 - (metrics.cash_flow_volatility / this.liquidityThresholds.max_volatility) * 20);
      score += volatilityScore;
      evaluations.push({
        metric: 'cash_flow_volatility',
        value: metrics.cash_flow_volatility,
        threshold: this.liquidityThresholds.max_volatility,
        score: volatilityScore,
        maxScore: 20,
        passed: true,
        explanation: `Cash flow volatility of ${(metrics.cash_flow_volatility * 100).toFixed(1)}% is within acceptable range`
      });
    } else {
      evaluations.push({
        metric: 'cash_flow_volatility',
        value: metrics.cash_flow_volatility,
        threshold: this.liquidityThresholds.max_volatility,
        score: 0,
        maxScore: 20,
        passed: false,
        explanation: `Cash flow volatility of ${(metrics.cash_flow_volatility * 100).toFixed(1)}% exceeds maximum ${(this.liquidityThresholds.max_volatility * 100)}%`
      });
    }

    // 3. Liquidity Ratio Check (20 points)
    if (metrics.liquidity_ratio >= this.liquidityThresholds.min_liquidity_ratio) {
      const ratioScore = Math.min(20, (metrics.liquidity_ratio / this.liquidityThresholds.min_liquidity_ratio) * 15 + 5);
      score += ratioScore;
      evaluations.push({
        metric: 'liquidity_ratio',
        value: metrics.liquidity_ratio,
        threshold: this.liquidityThresholds.min_liquidity_ratio,
        score: ratioScore,
        maxScore: 20,
        passed: true,
        explanation: `Liquidity ratio of ${metrics.liquidity_ratio.toFixed(2)} meets minimum requirement`
      });
    } else {
      evaluations.push({
        metric: 'liquidity_ratio',
        value: metrics.liquidity_ratio,
        threshold: this.liquidityThresholds.min_liquidity_ratio,
        score: 0,
        maxScore: 20,
        passed: false,
        explanation: `Liquidity ratio of ${metrics.liquidity_ratio.toFixed(2)} below minimum ${this.liquidityThresholds.min_liquidity_ratio}`
      });
    }

    // 4. Days of Cash Check (20 points)
    if (metrics.days_of_cash >= this.liquidityThresholds.min_days_of_cash) {
      const daysScore = Math.min(20, (metrics.days_of_cash / this.liquidityThresholds.min_days_of_cash) * 15 + 5);
      score += daysScore;
      evaluations.push({
        metric: 'days_of_cash',
        value: metrics.days_of_cash,
        threshold: this.liquidityThresholds.min_days_of_cash,
        score: daysScore,
        maxScore: 20,
        passed: true,
        explanation: `${metrics.days_of_cash.toFixed(0)} days of cash reserves meets minimum requirement`
      });
    } else {
      evaluations.push({
        metric: 'days_of_cash',
        value: metrics.days_of_cash,
        threshold: this.liquidityThresholds.min_days_of_cash,
        score: 0,
        maxScore: 20,
        passed: false,
        explanation: `${metrics.days_of_cash.toFixed(0)} days of cash reserves below minimum ${this.liquidityThresholds.min_days_of_cash} days`
      });
    }

    // 5. End of Month Balance Check (20 points)
    if (metrics.min_end_of_month_balance >= this.liquidityThresholds.min_end_of_month_balance) {
      const balanceScore = Math.min(20, Math.max(0, (metrics.min_end_of_month_balance / 1000) * 5 + 10));
      score += balanceScore;
      evaluations.push({
        metric: 'min_end_of_month_balance',
        value: metrics.min_end_of_month_balance,
        threshold: this.liquidityThresholds.min_end_of_month_balance,
        score: balanceScore,
        maxScore: 20,
        passed: true,
        explanation: `Minimum end-of-month balance of $${metrics.min_end_of_month_balance.toFixed(2)} remains positive`
      });
    } else {
      evaluations.push({
        metric: 'min_end_of_month_balance',
        value: metrics.min_end_of_month_balance,
        threshold: this.liquidityThresholds.min_end_of_month_balance,
        score: 0,
        maxScore: 20,
        passed: false,
        explanation: `Minimum end-of-month balance of $${metrics.min_end_of_month_balance.toFixed(2)} is negative`
      });
    }

    // Determine liquidity tier
    const finalScore = Math.round(score);
    let tier = 'RED';
    let liquidityLevel = 'Poor';
    
    if (finalScore >= this.liquidityTiers.GREEN.min) {
      tier = 'GREEN';
      liquidityLevel = 'Strong';
    } else if (finalScore >= this.liquidityTiers.YELLOW.min) {
      tier = 'YELLOW';
      liquidityLevel = 'Moderate';
    }

    // Generate grade 5 explanation based on tier
    let grade5_explanation;
    if (tier === 'GREEN') {
      grade5_explanation = "Great job! Your money situation looks really good. You have more money coming in than going out, and you're saving money each month. This means you can easily pay back a loan.";
    } else if (tier === 'YELLOW') {
      grade5_explanation = "Your money situation is okay, but could be better. Sometimes you have enough money, but other times it might be tight. You should be careful about taking on too much debt.";
    } else {
      grade5_explanation = "Your money situation needs attention. You're spending more money than you're getting, which makes it hard to pay bills. Taking on a loan right now might be difficult.";
    }

    return {
      score: finalScore,
      maxScore,
      percentage: Math.round((finalScore / maxScore) * 100),
      tier,
      liquidityLevel,
      meaning: this.liquidityTiers[tier].meaning,
      grade5_explanation,
      evaluations,
      metrics,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Evaluate affordability score based on calculated metrics
   * @param {Object} metrics - Affordability metrics
   * @returns {Object} Affordability score evaluation
   */
  evaluateAffordabilityScore(metrics) {
    let score = 0;
    const maxScore = 100;
    const evaluations = [];

    // 1. DSCR Check (25 points)
    if (metrics.dscr >= this.affordabilityThresholds.min_dscr) {
      const dscrScore = Math.min(25, Math.max(0, (metrics.dscr - 1.0) * 10 + 15));
      score += dscrScore;
      evaluations.push({
        metric: 'dscr',
        value: metrics.dscr,
        threshold: this.affordabilityThresholds.min_dscr,
        score: dscrScore,
        maxScore: 25,
        passed: true,
        explanation: `DSCR of ${metrics.dscr.toFixed(2)} shows you can cover loan payments with your income`
      });
    } else {
      evaluations.push({
        metric: 'dscr',
        value: metrics.dscr,
        threshold: this.affordabilityThresholds.min_dscr,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `DSCR of ${metrics.dscr.toFixed(2)} indicates difficulty covering loan payments`
      });
    }

    // 2. LTI Check (25 points)
    if (metrics.lti <= this.affordabilityThresholds.max_lti) {
      const ltiScore = Math.max(0, 25 - (metrics.lti / this.affordabilityThresholds.max_lti) * 25);
      score += ltiScore;
      evaluations.push({
        metric: 'lti',
        value: metrics.lti,
        threshold: this.affordabilityThresholds.max_lti,
        score: ltiScore,
        maxScore: 25,
        passed: true,
        explanation: `LTI of ${(metrics.lti * 100).toFixed(1)}% is within acceptable limits`
      });
    } else {
      evaluations.push({
        metric: 'lti',
        value: metrics.lti,
        threshold: this.affordabilityThresholds.max_lti,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `LTI of ${(metrics.lti * 100).toFixed(1)}% exceeds recommended maximum of 50%`
      });
    }

    // 3. Affordability Ratio Check (25 points)
    if (metrics.affordability_ratio <= this.affordabilityThresholds.max_affordability_ratio) {
      const affordabilityScore = Math.max(0, 25 - (metrics.affordability_ratio / this.affordabilityThresholds.max_affordability_ratio) * 25);
      score += affordabilityScore;
      evaluations.push({
        metric: 'affordability_ratio',
        value: metrics.affordability_ratio,
        threshold: this.affordabilityThresholds.max_affordability_ratio,
        score: affordabilityScore,
        maxScore: 25,
        passed: true,
        explanation: `Monthly payment ratio of ${(metrics.affordability_ratio * 100).toFixed(1)}% is manageable`
      });
    } else {
      evaluations.push({
        metric: 'affordability_ratio',
        value: metrics.affordability_ratio,
        threshold: this.affordabilityThresholds.max_affordability_ratio,
        score: 0,
        maxScore: 25,
        passed: false,
        explanation: `Monthly payment ratio of ${(metrics.affordability_ratio * 100).toFixed(1)}% exceeds recommended 30%`
      });
    }

    // 4. Savings Buffer Check (25 points)
    if (metrics.savings_buffer_ratio >= this.affordabilityThresholds.min_savings_buffer_ratio) {
      const bufferScore = Math.min(25, Math.max(0, (metrics.savings_buffer_ratio / this.affordabilityThresholds.min_savings_buffer_ratio) * 15 + 10));
      score += bufferScore;
      evaluations.push({
        metric: 'savings_buffer_ratio',
        value: metrics.savings_buffer_ratio,
        threshold: this.affordabilityThresholds.min_savings_buffer_ratio,
        score: bufferScore,
        maxScore: 25,
        passed: true,
        explanation: `Savings buffer of ${metrics.savings_buffer_ratio.toFixed(1)} months provides good financial security`
      });
    } else {
      const partialScore = Math.max(0, (metrics.savings_buffer_ratio / this.affordabilityThresholds.min_savings_buffer_ratio) * 15);
      score += partialScore;
      evaluations.push({
        metric: 'savings_buffer_ratio',
        value: metrics.savings_buffer_ratio,
        threshold: this.affordabilityThresholds.min_savings_buffer_ratio,
        score: partialScore,
        maxScore: 25,
        passed: false,
        explanation: `Savings buffer of ${metrics.savings_buffer_ratio.toFixed(1)} months is below recommended 3 months`
      });
    }

    // Determine tier and level
    const finalScore = Math.round(score);
    let tier = 'RED';
    let affordabilityLevel = 'Low';
    
    if (finalScore >= this.affordabilityTiers.GREEN.min) {
      tier = 'GREEN';
      affordabilityLevel = 'High';
    } else if (finalScore >= this.affordabilityTiers.YELLOW.min) {
      tier = 'YELLOW';
      affordabilityLevel = 'Moderate';
    }

    // Generate grade 5 explanation based on tier
    let grade5_explanation;
    if (tier === 'GREEN') {
      grade5_explanation = "Great job! You can easily afford your loans, they don't take up too much of your money, and you have good savings. You're in a strong position!";
    } else if (tier === 'YELLOW') {
      grade5_explanation = "You can handle your loans okay, but they might be taking up more of your money than ideal, or you might need to save more.";
    } else {
      grade5_explanation = "Warning! Your loans might be too big for your income, or you don't have enough savings. This could cause serious problems if not fixed.";
    }

    return {
      score: finalScore,
      maxScore,
      percentage: Math.round((finalScore / maxScore) * 100),
      tier,
      affordabilityLevel,
      meaning: this.affordabilityTiers[tier].meaning,
      grade5_explanation,
      evaluations,
      metrics,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Calculate comprehensive liquidity score for an application
   * @param {Object} application - Application data
   * @param {Array} transactions - Transaction history
   * @returns {Object} Complete liquidity assessment
   */
  async calculateLiquidityScore(application, transactions = []) {
    try {
      // Calculate liquidity metrics
      const metrics = this.calculateLiquidityMetrics(transactions);
      
      // Evaluate liquidity score
      const liquidityEvaluation = this.evaluateLiquidityScore(metrics);
      
      // Add application context
      liquidityEvaluation.applicationId = application.id;
      liquidityEvaluation.customerName = application.customer_name;
      
      return liquidityEvaluation;
      
    } catch (error) {
      console.error('Error calculating liquidity score:', error);
      throw new AppError('Liquidity score calculation failed', 500, 'LIQUIDITY_SCORING_ERROR');
    }
  }

  /**
   * Calculate comprehensive affordability score for an application
   * @param {Object} application - Application data
   * @param {Array} transactions - Transaction history
   * @returns {Object} Complete affordability assessment
   */
  async calculateAffordabilityScore(application, transactions = []) {
    try {
      // Calculate affordability metrics
      const metrics = this.calculateAffordabilityMetrics(transactions, application);
      
      // Evaluate affordability score
      const affordabilityEvaluation = this.evaluateAffordabilityScore(metrics);
      
      // Add application context
      affordabilityEvaluation.applicationId = application.id;
      affordabilityEvaluation.customerName = application.customer_name;
      
      return affordabilityEvaluation;
      
    } catch (error) {
      console.error('Error calculating affordability score:', error);
      throw new AppError('Affordability score calculation failed', 500, 'AFFORDABILITY_SCORING_ERROR');
    }
  }

  /**
   * Calculate comprehensive risk score for an application
   * @param {Object} application - Application data
   * @param {Array} transactions - Transaction history
   * @returns {Object} Complete risk assessment
   */
  async calculateRiskScore(application, transactions = []) {
    try {
      // Calculate financial metrics
      const metrics = this.calculateFinancialMetrics(transactions);
      
      // Evaluate risk score
      const riskEvaluation = this.evaluateRiskScore(metrics);
      
      // Add application context
      riskEvaluation.applicationId = application.id;
      riskEvaluation.customerName = application.customer_name;
      
      return riskEvaluation;
      
    } catch (error) {
      console.error('Error calculating risk score:', error);
      throw new AppError('Risk score calculation failed', 500, 'RISK_SCORING_ERROR');
    }
  }

  /**
   * Calculate comprehensive assessment including both risk and liquidity scores
   * @param {Object} application - Application data
   * @param {Array} transactions - Transaction history
   * @returns {Object} Complete assessment with both risk and liquidity scores
   */
  async calculateComprehensiveAssessment(application, transactions = []) {
    try {
      // Calculate both risk and liquidity assessments
      const riskAssessment = await this.calculateRiskScore(application, transactions);
      const liquidityAssessment = await this.calculateLiquidityScore(application, transactions);
      
      // Calculate combined score (weighted average: 60% risk, 40% liquidity)
      const combinedScore = Math.round((riskAssessment.score * 0.6) + (liquidityAssessment.score * 0.4));
      
      // Determine overall tier based on combined score
      let overallTier = 'RED';
      if (combinedScore >= 80) {
        overallTier = 'GREEN';
      } else if (combinedScore >= 60) {
        overallTier = 'YELLOW';
      }
      
      return {
        applicationId: application.id,
        customerName: application.customer_name,
        combinedScore,
        overallTier,
        riskAssessment,
        liquidityAssessment,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('Error calculating comprehensive assessment:', error);
      throw new AppError('Comprehensive assessment calculation failed', 500, 'ASSESSMENT_ERROR');
    }
  }

  /**
   * Save risk assessment to database
   * @param {Object} riskAssessment - Risk assessment result
   * @returns {Promise<number>} Assessment ID
   */
  async saveRiskAssessment(riskAssessment) {
    const supabase = getSupabase();
    
    const { data, error } = await supabase
      .from('risk_assessments')
      .insert({
        application_id: riskAssessment.applicationId,
        risk_score: riskAssessment.score,
        risk_percentage: riskAssessment.percentage,
        risk_tier: riskAssessment.tier,
        risk_level: riskAssessment.riskLevel,
        financial_metrics: JSON.stringify(riskAssessment.metrics),
        evaluations: JSON.stringify(riskAssessment.evaluations),
        assessment_date: riskAssessment.timestamp
      })
      .select('id')
      .single();
    
    if (error) {
      throw new AppError('Failed to save risk assessment', 500, 'DATABASE_ERROR');
    }
    
    return data.id;
  }

  /**
   * Save liquidity assessment to database
   * @param {Object} liquidityAssessment - Liquidity assessment result
   * @returns {Promise<number>} Assessment ID
   */
  async saveLiquidityAssessment(liquidityAssessment) {
    const supabase = getSupabase();
    
    try {
      const { data, error } = await supabase
        .from('liquidity_assessments')
        .insert({
          application_id: liquidityAssessment.applicationId,
          liquidity_score: liquidityAssessment.score,
          liquidity_tier: liquidityAssessment.tier,
          net_cash_flow: liquidityAssessment.metrics.net_cash_flow,
          cash_flow_volatility: liquidityAssessment.metrics.cash_flow_volatility,
          liquidity_ratio: liquidityAssessment.metrics.liquidity_ratio,
          days_of_cash: liquidityAssessment.metrics.days_of_cash,
          min_end_of_month_balance: liquidityAssessment.metrics.min_end_of_month_balance,
          disposable_monthly_income: liquidityAssessment.metrics.disposable_monthly_income,
          metrics_data: JSON.stringify(liquidityAssessment.metrics),
          assessment_date: new Date().toISOString()
        })
        .select('id')
        .single();

      if (error) {
        console.error('Error saving liquidity assessment:', error);
        throw new AppError('Failed to save liquidity assessment', 500, 'DATABASE_ERROR');
      }

      const assessmentId = data.id;
      console.log(`Liquidity assessment saved with ID: ${assessmentId}`);
      return assessmentId;
      
    } catch (error) {
      console.error('Error in saveLiquidityAssessment:', error);
      throw error;
    }
  }

  /**
   * Save affordability assessment to database
   * @param {Object} affordabilityAssessment - Affordability assessment result
   * @returns {Promise<number>} Assessment ID
   */
  async saveAffordabilityAssessment(affordabilityAssessment) {
    const supabase = getSupabase();
    
    try {
      const { data, error } = await supabase
        .from('affordability_assessments')
        .insert({
          application_id: affordabilityAssessment.applicationId,
          customer_name: affordabilityAssessment.customerName,
          disposable_monthly_income: affordabilityAssessment.metrics.disposable_monthly_income,
          monthly_loan_payment: affordabilityAssessment.metrics.monthly_loan_payment,
          dscr: affordabilityAssessment.metrics.dscr,
          lti: affordabilityAssessment.metrics.lti,
          affordability_ratio: affordabilityAssessment.metrics.affordability_ratio || 0,
          savings_buffer_ratio: affordabilityAssessment.metrics.savings_buffer_ratio || 0,
          final_score: affordabilityAssessment.score,
          final_tier: affordabilityAssessment.tier
        })
        .select('id')
        .single();

      if (error) {
        console.error('Error saving affordability assessment:', error);
        throw new AppError('Failed to save affordability assessment', 500, 'DATABASE_ERROR');
      }

      const assessmentId = data.id;
      console.log(`Affordability assessment saved with ID: ${assessmentId}`);
      return assessmentId;
      
    } catch (error) {
      console.error('Error in saveAffordabilityAssessment:', error);
      throw error;
    }
  }

  /**
   * Get risk assessment explanation in simple terms
   * @param {Object} riskAssessment - Risk assessment result
   * @returns {Array} Array of explanations
   */
  getSimpleExplanation(riskAssessment) {
    const explanations = [];
    
    // Overall assessment
    if (riskAssessment.tier === 'GREEN') {
      explanations.push("Great job! Your money habits are working well. You have good savings, steady income, and you don't spend too much.");
    } else if (riskAssessment.tier === 'YELLOW') {
      explanations.push("You're doing okay, but there are some things to improve, like maybe saving more or keeping better track of your spending.");
    } else {
      explanations.push("Warning! You need to make some changes in how you handle your money. You might be spending too much or not saving enough.");
    }
    
    // Specific metric explanations
    riskAssessment.evaluations.forEach(evaluation => {
      if (!evaluation.passed) {
        switch (evaluation.metric) {
          case 'avg_account_balance':
            explanations.push("Try to keep at least 5000 in your account on average. This is like having a safety net in case something unexpected happens.");
            break;
          case 'income_stability':
            explanations.push("Your money coming in should stay mostly the same each month. Big ups and downs in your income make it hard to plan ahead.");
            break;
          case 'overdraft_frequency':
            explanations.push("You shouldn't spend more money than you have in your account. This should happen very rarely - less than 5 times out of 100.");
            break;
          case 'expense_coverage_ratio':
            explanations.push("The money you get should be at least one and a half times more than what you spend. If you spend $1000, you should get at least $1500.");
            break;
        }
      }
    });
    
    return explanations;
  }
}

module.exports = new RiskScoringEngine();