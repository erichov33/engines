const { getSupabaseClient } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * Scoring Engine for Loan Applications
 * Implements automated decision-making with configurable rules
 */
class ScoringEngine {
  constructor() {
    this.rules = [
      {
        id: 'income_verification',
        name: 'Income Verification',
        description: 'Minimum monthly income requirement',
        weight: 25,
        evaluate: (application) => {
          const income = parseFloat(application.monthly_income) || 0;
          if (income >= 50000) return { score: 25, passed: true, reason: 'High income (50k+)' };
          if (income >= 30000) return { score: 20, passed: true, reason: 'Good income (30k+)' };
          if (income >= 15000) return { score: 15, passed: true, reason: 'Moderate income (15k+)' };
          if (income >= 5000) return { score: 10, passed: true, reason: 'Low income (5k+)' };
          return { score: 0, passed: false, reason: 'Insufficient income (<5k)' };
        }
      },
      {
        id: 'employment_stability',
        name: 'Employment Stability',
        description: 'Employment duration and status',
        weight: 20,
        evaluate: (application) => {
          const duration = parseInt(application.employment_duration) || 0;
          const status = application.employment_status?.toLowerCase();
          
          if (status === 'permanent' && duration >= 24) {
            return { score: 20, passed: true, reason: 'Permanent employment 2+ years' };
          }
          if (status === 'permanent' && duration >= 12) {
            return { score: 15, passed: true, reason: 'Permanent employment 1+ year' };
          }
          if (status === 'contract' && duration >= 12) {
            return { score: 12, passed: true, reason: 'Contract employment 1+ year' };
          }
          if (duration >= 6) {
            return { score: 8, passed: true, reason: 'Employment 6+ months' };
          }
          if (duration >= 3) {
            return { score: 5, passed: true, reason: 'Employment 3+ months' };
          }
          return { score: 0, passed: false, reason: 'Insufficient employment history' };
        }
      },
      {
        id: 'loan_amount_ratio',
        name: 'Loan-to-Income Ratio',
        description: 'Requested amount vs monthly income',
        weight: 20,
        evaluate: (application) => {
          const income = parseFloat(application.monthly_income) || 0;
          const requestedAmount = parseFloat(application.requested_amount) || 0;
          
          if (income === 0) {
            return { score: 0, passed: false, reason: 'No income data' };
          }
          
          const ratio = requestedAmount / income;
          
          if (ratio <= 1) return { score: 20, passed: true, reason: 'Low risk ratio (≤1x income)' };
          if (ratio <= 2) return { score: 15, passed: true, reason: 'Moderate ratio (≤2x income)' };
          if (ratio <= 3) return { score: 10, passed: true, reason: 'Higher ratio (≤3x income)' };
          if (ratio <= 5) return { score: 5, passed: true, reason: 'High ratio (≤5x income)' };
          return { score: 0, passed: false, reason: 'Excessive ratio (>5x income)' };
        }
      },
      {
        id: 'document_completeness',
        name: 'Document Completeness',
        description: 'Required documents submitted',
        weight: 15,
        evaluate: (application) => {
          const documents = application.documents ? JSON.parse(application.documents) : [];
          const requiredDocs = ['id_document', 'proof_of_income', 'bank_statement'];
          
          const submittedCount = requiredDocs.filter(doc => 
            documents.some(d => d.type === doc)
          ).length;
          
          const completeness = submittedCount / requiredDocs.length;
          
          if (completeness === 1) return { score: 15, passed: true, reason: 'All documents submitted' };
          if (completeness >= 0.67) return { score: 10, passed: true, reason: 'Most documents submitted' };
          if (completeness >= 0.33) return { score: 5, passed: true, reason: 'Some documents submitted' };
          return { score: 0, passed: false, reason: 'Insufficient documentation' };
        }
      },
      {
        id: 'application_consistency',
        name: 'Application Consistency',
        description: 'Data consistency and completeness',
        weight: 20,
        evaluate: (application) => {
          let score = 20;
          let issues = [];
          
          // Check required fields
          const requiredFields = ['customer_name', 'customer_id', 'customer_email', 'customer_phone'];
          const missingFields = requiredFields.filter(field => !application[field] || application[field].trim() === '');
          
          if (missingFields.length > 0) {
            score -= missingFields.length * 3;
            issues.push(`Missing: ${missingFields.join(', ')}`);
          }
          
          // Validate email format
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (application.customer_email && !emailRegex.test(application.customer_email)) {
            score -= 5;
            issues.push('Invalid email format');
          }
          
          // Validate phone format (basic)
          const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
          if (application.customer_phone && !phoneRegex.test(application.customer_phone)) {
            score -= 3;
            issues.push('Invalid phone format');
          }
          
          // Check for reasonable values
          if (application.monthly_income && (application.monthly_income < 0 || application.monthly_income > 10000000)) {
            score -= 5;
            issues.push('Unrealistic income value');
          }
          
          if (application.requested_amount && (application.requested_amount < 0 || application.requested_amount > 1000000)) {
            score -= 5;
            issues.push('Unrealistic loan amount');
          }
          
          score = Math.max(0, score);
          const passed = score >= 10;
          
          return {
            score,
            passed,
            reason: issues.length > 0 ? issues.join('; ') : 'Application data consistent'
          };
        }
      }
    ];
  }
  
  /**
   * Calculate credit score for an application
   * @param {Object} application - The loan application data
   * @returns {Object} Scoring result with score, decision, and explanations
   */
  async calculateScore(application) {
    try {
      const results = {
        applicationId: application.id,
        totalScore: 0,
        maxScore: 100,
        decision: 'REJECTED',
        ruleResults: [],
        explanation: [],
        timestamp: new Date().toISOString()
      };
      
      // Evaluate each rule
      for (const rule of this.rules) {
        try {
          const ruleResult = rule.evaluate(application);
          
          const ruleData = {
            ruleId: rule.id,
            ruleName: rule.name,
            weight: rule.weight,
            score: ruleResult.score,
            maxScore: rule.weight,
            passed: ruleResult.passed,
            reason: ruleResult.reason
          };
          
          results.ruleResults.push(ruleData);
          results.totalScore += ruleResult.score;
          
          // Add to explanation
          const status = ruleResult.passed ? '✓' : '✗';
          results.explanation.push(
            `${status} ${rule.name}: ${ruleResult.reason} (${ruleResult.score}/${rule.weight} points)`
          );
          
        } catch (ruleError) {
          console.error(`Error evaluating rule ${rule.id}:`, ruleError);
          
          // Add failed rule to results
          results.ruleResults.push({
            ruleId: rule.id,
            ruleName: rule.name,
            weight: rule.weight,
            score: 0,
            maxScore: rule.weight,
            passed: false,
            reason: 'Rule evaluation failed',
            error: ruleError.message
          });
          
          results.explanation.push(`✗ ${rule.name}: Evaluation failed (0/${rule.weight} points)`);
        }
      }
      
      // Calculate percentage score
      results.scorePercentage = Math.round((results.totalScore / results.maxScore) * 100);
      
      // Determine decision based on score
      if (results.scorePercentage >= 70) {
        results.decision = 'APPROVED';
        results.riskLevel = 'LOW';
      } else if (results.scorePercentage >= 50) {
        results.decision = 'REVIEW';
        results.riskLevel = 'MEDIUM';
      } else if (results.scorePercentage >= 30) {
        results.decision = 'CONDITIONAL';
        results.riskLevel = 'HIGH';
      } else {
        results.decision = 'REJECTED';
        results.riskLevel = 'VERY_HIGH';
      }
      
      // Add decision explanation
      results.explanation.unshift(
        `Final Score: ${results.totalScore}/${results.maxScore} (${results.scorePercentage}%) - ${results.decision}`
      );
      
      return results;
      
    } catch (error) {
      console.error('Error in scoring engine:', error);
      throw new AppError('Scoring calculation failed', 500, 'SCORING_ERROR');
    }
  }
  
  /**
   * Get product recommendations based on score
   * @param {Object} scoringResult - Result from calculateScore
   * @param {Array} availableProducts - Available products from database
   * @returns {Array} Recommended products with rationale
   */
  async getProductRecommendations(scoringResult, availableProducts) {
    const recommendations = [];
    const score = scoringResult.scorePercentage;
    const decision = scoringResult.decision;
    
    for (const product of availableProducts) {
      if (!product.is_active) continue;
      
      const eligibilityRules = product.eligibility_rules ? JSON.parse(product.eligibility_rules) : [];
      let isEligible = true;
      let reasons = [];
      
      // Check score requirements
      if (score < product.min_score_required || score > product.max_score_required) {
        isEligible = false;
        reasons.push(`Score ${score}% outside range ${product.min_score_required}-${product.max_score_required}%`);
      }
      
      // Check specific eligibility rules
      for (const rule of eligibilityRules) {
        // This would be expanded based on specific rule types
        if (rule.rule === 'min_score' && score < rule.value) {
          isEligible = false;
          reasons.push(rule.description || `Minimum score ${rule.value}% required`);
        }
      }
      
      if (isEligible) {
        // Calculate recommended amount based on score and product limits
        let recommendedAmount = product.min_amount;
        
        if (score >= 80) {
          recommendedAmount = Math.min(product.max_amount, product.max_amount * 0.9);
        } else if (score >= 60) {
          recommendedAmount = Math.min(product.max_amount, product.max_amount * 0.7);
        } else if (score >= 40) {
          recommendedAmount = Math.min(product.max_amount, product.max_amount * 0.5);
        } else {
          recommendedAmount = Math.min(product.max_amount, product.max_amount * 0.3);
        }
        
        // Enhanced recommendation details for approved applications
        const recommendation = {
          productId: product.id,
          productName: product.name,
          productType: product.type,
          recommendedAmount: Math.round(recommendedAmount),
          maxAmount: product.max_amount,
          minAmount: product.min_amount,
          interestRate: product.interest_rate,
          termMonths: product.term_months,
          priority: this.getProductPriority(product.type, score),
          rationale: `Score ${score}% qualifies for ${product.name} with recommended amount of ${Math.round(recommendedAmount)}`,
          eligible: true,
          features: product.features ? JSON.parse(product.features) : [],
          benefits: this.getProductBenefits(product, score),
          nextSteps: this.getProductNextSteps(product, decision)
        };
        
        recommendations.push(recommendation);
      } else {
        // Add as not recommended with reasons
        recommendations.push({
          productId: product.id,
          productName: product.name,
          productType: product.type,
          eligible: false,
          reasons: reasons,
          rationale: `Not eligible: ${reasons.join(', ')}`,
          improvementTips: this.getImprovementTips(product, score, reasons)
        });
      }
    }
    
    // Sort by priority (eligible first, then by priority score)
    const sortedRecommendations = recommendations.sort((a, b) => {
      if (a.eligible === false && b.eligible !== false) return 1;
      if (a.eligible !== false && b.eligible === false) return -1;
      return (b.priority || 0) - (a.priority || 0);
    });
    
    // Add alternative suggestions for declined applications
    if (decision === 'REJECTED') {
      return this.addAlternativeSuggestions(sortedRecommendations, score);
    }
    
    return sortedRecommendations;
  }
  
  /**
   * Get product priority based on type and score
   * @param {string} productType - Type of product
   * @param {number} score - Credit score percentage
   * @returns {number} Priority score (higher = more recommended)
   */
  getProductPriority(productType, score) {
    const priorities = {
      'airtime': score <= 40 ? 10 : 3,
      'bnpl': score >= 40 && score <= 80 ? 8 : 4,
      'cash': score >= 70 ? 9 : 2,
      'device': score >= 60 ? 7 : 3
    };
    
    return priorities[productType] || 1;
  }
  
  /**
   * Get product benefits based on score
   * @param {Object} product - Product details
   * @param {number} score - Credit score percentage
   * @returns {Array} List of benefits
   */
  getProductBenefits(product, score) {
    const benefits = [];
    
    if (score >= 80) {
      benefits.push('Premium interest rates');
      benefits.push('Higher loan limits');
      benefits.push('Fast approval process');
    } else if (score >= 60) {
      benefits.push('Competitive interest rates');
      benefits.push('Standard processing time');
    } else {
      benefits.push('Starter-friendly terms');
      benefits.push('Build your credit history');
    }
    
    // Product-specific benefits
    switch (product.type) {
      case 'airtime':
        benefits.push('Instant airtime top-up');
        benefits.push('No collateral required');
        break;
      case 'cash':
        benefits.push('Flexible repayment terms');
        benefits.push('Multiple disbursement options');
        break;
      case 'device':
        benefits.push('Latest device models');
        benefits.push('Device insurance included');
        break;
      case 'bnpl':
        benefits.push('Shop now, pay later');
        benefits.push('Interest-free periods available');
        break;
    }
    
    return benefits;
  }
  
  /**
   * Get next steps for product application
   * @param {Object} product - Product details
   * @param {string} decision - Application decision
   * @returns {Array} List of next steps
   */
  getProductNextSteps(product, decision) {
    const steps = [];
    
    if (decision === 'APPROVED') {
      steps.push('Click "Apply Now" to proceed with this product');
      steps.push('Complete additional product-specific requirements');
      steps.push('Review and sign loan agreement');
      steps.push('Receive funds within 24-48 hours');
    } else {
      steps.push('Improve your credit profile');
      steps.push('Consider smaller loan amounts');
      steps.push('Reapply after 30 days');
    }
    
    return steps;
  }
  
  /**
   * Get improvement tips for ineligible products
   * @param {Object} product - Product details
   * @param {number} score - Credit score percentage
   * @param {Array} reasons - Ineligibility reasons
   * @returns {Array} List of improvement tips
   */
  getImprovementTips(product, score, reasons) {
    const tips = [];
    
    if (score < product.min_score_required) {
      tips.push(`Improve your credit score to at least ${product.min_score_required}%`);
      tips.push('Consider making timely payments on existing loans');
      tips.push('Reduce your debt-to-income ratio');
    }
    
    if (reasons.some(r => r.includes('income'))) {
      tips.push('Increase your monthly income');
      tips.push('Provide additional income sources documentation');
    }
    
    if (reasons.some(r => r.includes('employment'))) {
      tips.push('Maintain stable employment for longer periods');
      tips.push('Consider permanent employment opportunities');
    }
    
    tips.push('Start with smaller loan products to build credit history');
    
    return tips;
  }
  
  /**
   * Add alternative suggestions for declined applications
   * @param {Array} recommendations - Current recommendations
   * @param {number} score - Credit score percentage
   * @returns {Array} Enhanced recommendations with alternatives
   */
  addAlternativeSuggestions(recommendations, score) {
    const alternatives = [];
    
    // Suggest credit building options
    alternatives.push({
      type: 'credit_building',
      title: 'Build Your Credit Score',
      description: 'Start with smaller financial products to improve your creditworthiness',
      suggestions: [
        'Apply for a secured credit card',
        'Make timely payments on existing debts',
        'Keep credit utilization below 30%',
        'Consider a credit-builder loan'
      ],
      timeframe: '3-6 months'
    });
    
    // Suggest income improvement
    if (score < 30) {
      alternatives.push({
        type: 'income_improvement',
        title: 'Increase Your Income',
        description: 'Higher income can significantly improve your loan eligibility',
        suggestions: [
          'Seek additional income sources',
          'Consider part-time work or freelancing',
          'Upgrade your skills for better employment',
          'Document all income sources properly'
        ],
        timeframe: '1-3 months'
      });
    }
    
    // Suggest alternative products
    const eligibleProducts = recommendations.filter(r => r.eligible);
    if (eligibleProducts.length === 0) {
      alternatives.push({
        type: 'alternative_products',
        title: 'Consider These Alternatives',
        description: 'While traditional loans may not be available, consider these options',
        suggestions: [
          'Peer-to-peer lending platforms',
          'Community savings groups (chama)',
          'Microfinance institutions',
          'Family and friends financing'
        ],
        timeframe: 'Immediate'
      });
    }
    
    return {
      eligibleProducts: recommendations.filter(r => r.eligible),
      ineligibleProducts: recommendations.filter(r => !r.eligible),
      alternatives: alternatives,
      reapplicationAdvice: {
        waitPeriod: '30 days',
        improvementAreas: this.getImprovementAreas(score),
        nextSteps: [
          'Work on improving your credit score',
          'Increase your monthly income',
          'Reduce existing debt obligations',
          'Gather better documentation'
        ]
      }
    };
  }
  
  /**
   * Get specific improvement areas based on score
   * @param {number} score - Credit score percentage
   * @returns {Array} Areas for improvement
   */
  getImprovementAreas(score) {
    const areas = [];
    
    if (score < 30) {
      areas.push('Income verification and stability');
      areas.push('Employment history and documentation');
      areas.push('Debt management and reduction');
    } else if (score < 50) {
      areas.push('Credit history building');
      areas.push('Loan-to-income ratio improvement');
    } else {
      areas.push('Document completeness');
      areas.push('Application consistency');
    }
    
    return areas;
  }
  
  /**
   * Save scoring result to database
   * @param {Object} scoringResult - Result from calculateScore
   * @param {Array} recommendations - Product recommendations
   * @returns {Promise<number>} Decision ID
   */
  async saveDecision(scoringResult, recommendations) {
    const supabase = getSupabaseClient();
    
    const rulesTriggered = JSON.stringify(scoringResult.ruleResults);
    
    // Handle both simple array and enhanced recommendation object
    let recommendedProducts, alternativeSuggestions;
    
    if (recommendations.eligibleProducts) {
      // Enhanced recommendations with alternatives
      recommendedProducts = JSON.stringify(recommendations.eligibleProducts);
      alternativeSuggestions = JSON.stringify({
        alternatives: recommendations.alternatives,
        reapplicationAdvice: recommendations.reapplicationAdvice
      });
    } else {
      // Simple recommendations array
      recommendedProducts = JSON.stringify(recommendations.filter(r => r.eligible !== false));
      alternativeSuggestions = null;
    }
    
    const { data, error } = await supabase
      .from('decisions')
      .insert({
        application_id: scoringResult.applicationId,
        automated_score: scoringResult.scorePercentage,
        automated_decision: scoringResult.decision,
        rules_triggered: rulesTriggered,
        recommended_products: recommendedProducts,
        alternative_suggestions: alternativeSuggestions
      })
      .select('id')
      .single();
    
    if (error) {
      throw new AppError('Failed to save decision', 500, 'DATABASE_ERROR');
    }
    
    return data.id;
  }
}

module.exports = new ScoringEngine();