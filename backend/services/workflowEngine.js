const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');
const riskScoringEngine = require('./riskScoringEngine');

class WorkflowEngine {
  constructor() {
    this.operators = {
      'equals': (value, condition) => value == condition,
      'not_equals': (value, condition) => value != condition,
      'greater_than': (value, condition) => parseFloat(value) > parseFloat(condition),
      'less_than': (value, condition) => parseFloat(value) < parseFloat(condition),
      'greater_equal': (value, condition) => parseFloat(value) >= parseFloat(condition),
      'less_equal': (value, condition) => parseFloat(value) <= parseFloat(condition),
      'contains': (value, condition) => String(value).toLowerCase().includes(String(condition).toLowerCase()),
      'not_contains': (value, condition) => !String(value).toLowerCase().includes(String(condition).toLowerCase()),
      'starts_with': (value, condition) => String(value).toLowerCase().startsWith(String(condition).toLowerCase()),
      'ends_with': (value, condition) => String(value).toLowerCase().endsWith(String(condition).toLowerCase()),
      'in': (value, condition) => {
        const conditionArray = condition.split(',').map(item => item.trim());
        return conditionArray.includes(String(value));
      },
      'not_in': (value, condition) => {
        const conditionArray = condition.split(',').map(item => item.trim());
        return !conditionArray.includes(String(value));
      },
      'is_empty': (value) => !value || value === '' || value === null || value === undefined,
      'is_not_empty': (value) => value && value !== '' && value !== null && value !== undefined
    };
  }

  /**
   * Get the value from application data based on field name
   * Supports nested field access using dot notation (e.g., 'personal_info.age')
   */
  getFieldValue(applicationData, fieldName) {
    if (!fieldName || !applicationData) return null;
    
    // Handle dot notation for nested fields
    const fieldParts = fieldName.split('.');
    let value = applicationData;
    
    for (const part of fieldParts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        return null;
      }
    }
    
    return value;
  }

  /**
   * Evaluate a single condition against application data
   */
  evaluateCondition(condition, applicationData) {
    const { field_name, operator, value: conditionValue } = condition;
    const fieldValue = this.getFieldValue(applicationData, field_name);
    
    if (!this.operators[operator]) {
      console.warn(`Unknown operator: ${operator}`);
      return false;
    }
    
    try {
      return this.operators[operator](fieldValue, conditionValue);
    } catch (error) {
      console.error(`Error evaluating condition:`, error);
      return false;
    }
  }

  /**
   * Evaluate all conditions for a rule
   * Conditions in the same group are OR'd together
   * Different groups are AND'd together
   */
  evaluateConditions(conditions, applicationData) {
    if (!conditions || conditions.length === 0) return true;
    
    // Group conditions by condition_group
    const conditionGroups = {};
    conditions.forEach(condition => {
      const group = condition.condition_group || 0;
      if (!conditionGroups[group]) {
        conditionGroups[group] = [];
      }
      conditionGroups[group].push(condition);
    });
    
    // Evaluate each group (OR within group, AND between groups)
    const groupResults = Object.values(conditionGroups).map(group => {
      return group.some(condition => this.evaluateCondition(condition, applicationData));
    });
    
    // All groups must be true (AND)
    return groupResults.every(result => result);
  }

  /**
   * Execute workflow actions
   */
  async executeActions(actions, applicationData, ruleId) {
    const supabase = getSupabase();
    const results = [];
    
    for (const action of actions) {
      try {
        console.log(`Executing action: ${action.action_type} for application ${applicationData.id}`);
        const result = await this.executeAction(action, applicationData, supabase);
        results.push({
          action_type: action.action_type,
          success: true,
          result
        });
        
        // Log execution
        await this.logExecution(ruleId, applicationData.id, action.action_type, true, result, supabase);
      } catch (error) {
        console.error(`Error executing action ${action.action_type}:`, error);
        results.push({
          action_type: action.action_type,
          success: false,
          error: error.message
        });
        
        // Log execution failure
        await this.logExecution(ruleId, applicationData.id, action.action_type, false, error.message, supabase);
      }
    }
    
    return results;
  }

  /**
   * Execute a single action
   */
  async executeAction(action, applicationData, supabase) {
    const { action_type, action_data } = action;
    
    switch (action_type) {
      case 'update_status':
        return await this.updateApplicationStatus(applicationData.id, action_data.status, supabase);
      
      case 'set_priority':
        return await this.setApplicationPriority(applicationData.id, action_data.priority, supabase);
      
      case 'assign_reviewer':
        return await this.assignReviewer(applicationData.id, action_data.reviewer_id, supabase);
      
      case 'add_note':
        return await this.addApplicationNote(applicationData.id, action_data.note, supabase);
      
      case 'send_notification':
        return await this.sendNotification(applicationData, action_data, supabase);
      
      case 'calculate_score':
        return await this.calculateApplicationScore(applicationData, action_data, supabase);
      
      case 'calculate_risk_score':
        return await this.calculateRiskScore(applicationData, action_data, supabase);
      
      case 'set_risk_tier':
        return await this.setRiskTier(applicationData.id, action_data.risk_tier, supabase);
      
      case 'require_additional_docs':
        return await this.requireAdditionalDocuments(applicationData.id, action_data.documents, supabase);
      
      case 'flag_application':
        return await this.flagApplication(applicationData.id, action_data.flag_type, action_data.reason, supabase);
      
      case 'calculate_liquidity_score':
        return await this.calculateLiquidityScore(applicationData, action_data, supabase);
      
      case 'set_liquidity_tier':
        return await this.setLiquidityTier(applicationData.id, action_data.liquidity_tier, supabase);
      
      case 'calculate_comprehensive_assessment':
        return await this.calculateComprehensiveAssessment(applicationData, action_data, supabase);
      
      case 'calculate_affordability_score':
        return await this.calculateAffordabilityScore(applicationData, action_data, supabase);
      
      case 'set_affordability_tier':
        return await this.setAffordabilityTier(applicationData.id, action_data.affordability_tier, supabase);
      
      default:
        throw new Error(`Unknown action type: ${action_type}`);
    }
  }

  /**
   * Update application status
   */
  async updateApplicationStatus(applicationId, status, supabase) {
    const { data, error } = await supabase
      .from('applications')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { updated_status: status, application: data };
  }

  /**
   * Set application priority
   */
  async setApplicationPriority(applicationId, priority, supabase) {
    const { data, error } = await supabase
      .from('applications')
      .update({ priority, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { updated_priority: priority, application: data };
  }

  /**
   * Assign reviewer to application
   */
  async assignReviewer(applicationId, reviewerId, supabase) {
    const { data, error } = await supabase
      .from('applications')
      .update({ assigned_to: reviewerId, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { assigned_reviewer: reviewerId, application: data };
  }

  /**
   * Add note to application
   */
  async addApplicationNote(applicationId, note, supabase) {
    // This would require a notes table - for now, we'll add it to a notes field
    const { data: currentApp, error: fetchError } = await supabase
      .from('applications')
      .select('notes')
      .eq('id', applicationId)
      .single();
    
    if (fetchError) throw fetchError;
    
    const existingNotes = currentApp.notes || [];
    const newNote = {
      id: Date.now(),
      note,
      created_at: new Date().toISOString(),
      created_by: 'workflow_engine'
    };
    
    const updatedNotes = [...existingNotes, newNote];
    
    const { data, error } = await supabase
      .from('applications')
      .update({ notes: updatedNotes, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { added_note: newNote, application: data };
  }

  /**
   * Send notification (placeholder - would integrate with email/SMS service)
   */
  async sendNotification(applicationData, notificationData, supabase) {
    // Placeholder for notification logic
    console.log(`Sending notification: ${notificationData.message} to ${applicationData.email}`);
    return { notification_sent: true, message: notificationData.message };
  }

  /**
   * Calculate application score using scoring engine
   */
  async calculateApplicationScore(applicationData, scoreData, supabase) {
    const scoringEngine = require('./scoringEngine');
    const score = await scoringEngine.calculateScore(applicationData);
    
    const { data, error } = await supabase
      .from('applications')
      .update({ score, updated_at: new Date().toISOString() })
      .eq('id', applicationData.id)
      .select()
      .single();
    
    if (error) throw error;
    return { calculated_score: score, application: data };
  }

  /**
   * Flag application for review
   */
  async flagApplication(applicationId, flagType, reason, supabase) {
    const { data: currentApp, error: fetchError } = await supabase
      .from('applications')
      .select('flags')
      .eq('id', applicationId)
      .single();
    
    if (fetchError) throw fetchError;
    
    const existingFlags = currentApp.flags || [];
    const newFlag = {
      id: Date.now(),
      type: flagType,
      reason,
      created_at: new Date().toISOString(),
      created_by: 'workflow_engine'
    };
    
    const updatedFlags = [...existingFlags, newFlag];
    
    const { data, error } = await supabase
      .from('applications')
      .update({ flags: updatedFlags, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { added_flag: newFlag, application: data };
  }

  /**
   * Calculate risk score using risk scoring engine
   */
  async calculateRiskScore(applicationData, scoreData, supabase) {
     try {
       // Get transaction data for risk calculation
       const { data: transactions, error: transError } = await supabase
         .from('financial_transactions')
         .select('*')
         .eq('application_id', applicationData.id)
         .order('transaction_date', { ascending: true });
       
       if (transError) {
         console.warn('No transaction data found for risk calculation:', transError);
       }
       
       const riskAnalysis = await riskScoringEngine.calculateRiskScore(applicationData, transactions || []);
       
       // Save risk assessment
       await riskScoringEngine.saveRiskAssessment(riskAnalysis);
       
       const { data, error } = await supabase
         .from('applications')
         .update({ 
           risk_score: riskAnalysis.score,
           risk_tier: riskAnalysis.tier,
           risk_percentage: riskAnalysis.percentage,
           updated_at: new Date().toISOString() 
         })
         .eq('id', applicationData.id)
         .select()
         .single();
       
       if (error) throw error;
       return { risk_analysis: riskAnalysis, application: data };
     } catch (error) {
       console.error('Error calculating risk score:', error);
       throw new AppError('Risk score calculation failed', 500, 'RISK_CALCULATION_ERROR');
     }
   }

  /**
   * Set risk tier for application
   */
  async setRiskTier(applicationId, riskTier, supabase) {
    const { data, error } = await supabase
      .from('applications')
      .update({ risk_tier: riskTier, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { updated_risk_tier: riskTier, application: data };
  }

  /**
   * Require additional documents
   */
  async requireAdditionalDocuments(applicationId, documents, supabase) {
    const { data: currentApp, error: fetchError } = await supabase
      .from('applications')
      .select('required_documents')
      .eq('id', applicationId)
      .single();
    
    if (fetchError) throw fetchError;
    
    const existingDocs = currentApp.required_documents || [];
    const newRequiredDocs = documents.map(doc => ({
      id: Date.now() + Math.random(),
      document_type: doc,
      required_at: new Date().toISOString(),
      required_by: 'workflow_engine',
      status: 'pending'
    }));
    
    const updatedDocs = [...existingDocs, ...newRequiredDocs];
    
    const { data, error } = await supabase
      .from('applications')
      .update({ 
        required_documents: updatedDocs,
        status: 'pending_documents',
        updated_at: new Date().toISOString() 
      })
      .eq('id', applicationId)
      .select()
      .single();
    
    if (error) throw error;
    return { required_documents: newRequiredDocs, application: data };
  }

  /**
   * Calculate liquidity score for application
   */
  async calculateLiquidityScore(applicationData, scoreData, supabase) {
    try {
      // Get transaction data for liquidity calculation
      const { data: transactions, error: txError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('application_id', applicationData.id)
        .order('transaction_date', { ascending: true });

      if (txError) {
        console.error('Error fetching transactions for liquidity score:', txError);
      }

      // Calculate liquidity score using the risk scoring engine
      const liquidityAssessment = await riskScoringEngine.calculateLiquidityScore(
        applicationData,
        transactions || []
      );

      // Save the assessment
      const assessmentId = await riskScoringEngine.saveLiquidityAssessment(liquidityAssessment);

      // Update application with liquidity score
      const { error: updateError } = await supabase
        .from('applications')
        .update({
          liquidity_score: liquidityAssessment.score,
          liquidity_tier: liquidityAssessment.tier,
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationData.id);

      if (updateError) {
        console.error('Error updating application with liquidity score:', updateError);
      }

      console.log(`Liquidity score calculated for application ${applicationData.id}: ${liquidityAssessment.score}`);
      return {
        message: 'Liquidity score calculated successfully',
        score: liquidityAssessment.score,
        tier: liquidityAssessment.tier,
        assessmentId
      };
    } catch (error) {
      console.error('Error calculating liquidity score:', error);
      throw new AppError('Failed to calculate liquidity score', 500, 'LIQUIDITY_SCORING_ERROR');
    }
  }

  /**
   * Set liquidity tier for application
   */
  async setLiquidityTier(applicationId, liquidityTier, supabase) {
    try {
      const { data, error } = await supabase
        .from('applications')
        .update({
          liquidity_tier: liquidityTier.toUpperCase(),
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationId)
        .select()
        .single();

      if (error) {
        throw new AppError('Failed to update liquidity tier', 500, 'DATABASE_ERROR');
      }

      console.log(`Liquidity tier set to ${liquidityTier} for application ${applicationId}`);
      return {
        message: 'Liquidity tier updated successfully',
        liquidity_tier: liquidityTier.toUpperCase()
      };
    } catch (error) {
      console.error('Error setting liquidity tier:', error);
      throw error;
    }
  }

  /**
   * Calculate affordability score for an application
   */
  async calculateAffordabilityScore(applicationData, scoreData, supabase) {
    try {
      // Get transaction data
      const { data: transactions, error: txError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('application_id', applicationData.id)
        .order('transaction_date', { ascending: true });

      if (txError) {
        console.error('Error fetching transactions for affordability score:', txError);
      }

      // Calculate affordability score using the risk scoring engine
      const affordabilityAssessment = await riskScoringEngine.calculateAffordabilityScore(
        applicationData,
        transactions || []
      );

      // Save the assessment
      const assessmentId = await riskScoringEngine.saveAffordabilityAssessment(affordabilityAssessment);

      // Update application with affordability score
      const { error: updateError } = await supabase
        .from('applications')
        .update({
          affordability_score: affordabilityAssessment.score,
          affordability_tier: affordabilityAssessment.tier,
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationData.id);

      if (updateError) {
        console.error('Error updating application with affordability score:', updateError);
        throw updateError;
      }

      console.log(`Affordability score calculated: ${affordabilityAssessment.score} (${affordabilityAssessment.tier}) for application ${applicationData.id}`);
      return {
        message: 'Affordability score calculated successfully',
        assessment: affordabilityAssessment,
        assessment_id: assessmentId
      };
    } catch (error) {
      console.error('Error calculating affordability score:', error);
      throw error;
    }
  }

  /**
   * Set affordability tier for an application
   */
  async setAffordabilityTier(applicationId, affordabilityTier, supabase) {
    try {
      const { error } = await supabase
        .from('applications')
        .update({
          affordability_tier: affordabilityTier.toUpperCase(),
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      if (error) {
        console.error('Error setting affordability tier:', error);
        throw error;
      }

      console.log(`Affordability tier set to ${affordabilityTier} for application ${applicationId}`);
      return {
        message: 'Affordability tier updated successfully',
        affordability_tier: affordabilityTier.toUpperCase()
      };
    } catch (error) {
      console.error('Error setting affordability tier:', error);
      throw error;
    }
  }

  /**
   * Calculate comprehensive assessment (risk, liquidity, and affordability)
   */
  async calculateComprehensiveAssessment(applicationData, assessmentData, supabase) {
    try {
      // Get transaction data
      const { data: transactions, error: txError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('application_id', applicationData.id)
        .order('transaction_date', { ascending: true });

      if (txError) {
        console.error('Error fetching transactions for comprehensive assessment:', txError);
      }

      // Calculate all three assessments
      const riskAssessment = await riskScoringEngine.calculateRiskScore(applicationData, transactions || []);
      const liquidityAssessment = await riskScoringEngine.calculateLiquidityScore(applicationData, transactions || []);
      const affordabilityAssessment = await riskScoringEngine.calculateAffordabilityScore(applicationData, transactions || []);

      // Save all assessments
      const riskAssessmentId = await riskScoringEngine.saveRiskAssessment(riskAssessment);
      const liquidityAssessmentId = await riskScoringEngine.saveLiquidityAssessment(liquidityAssessment);
      const affordabilityAssessmentId = await riskScoringEngine.saveAffordabilityAssessment(affordabilityAssessment);

      // Calculate overall recommendation
      const allTiers = [riskAssessment.tier, liquidityAssessment.tier, affordabilityAssessment.tier];
      const overallTier = allTiers.includes('RED') ? 'RED' : allTiers.includes('YELLOW') ? 'YELLOW' : 'GREEN';
      const combinedScore = Math.round((riskAssessment.score + liquidityAssessment.score + affordabilityAssessment.score) / 3);

      // Update application with all scores
      const { error: updateError } = await supabase
        .from('applications')
        .update({
          risk_score: riskAssessment.score,
          risk_tier: riskAssessment.tier,
          liquidity_score: liquidityAssessment.score,
          liquidity_tier: liquidityAssessment.tier,
          affordability_score: affordabilityAssessment.score,
          affordability_tier: affordabilityAssessment.tier,
          combined_score: combinedScore,
          overall_tier: overallTier,
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationData.id);

      if (updateError) {
        console.error('Error updating application with comprehensive assessment:', updateError);
      }

      console.log(`Comprehensive assessment calculated for application ${applicationData.id}`);
      return {
        message: 'Comprehensive assessment calculated successfully',
        combinedScore: combinedScore,
        overallTier: overallTier,
        riskAssessment: riskAssessment,
        liquidityAssessment: liquidityAssessment,
        affordabilityAssessment: affordabilityAssessment,
        riskAssessmentId,
        liquidityAssessmentId,
        affordabilityAssessmentId
      };
    } catch (error) {
      console.error('Error calculating comprehensive assessment:', error);
      throw new AppError('Failed to calculate comprehensive assessment', 500, 'COMPREHENSIVE_ASSESSMENT_ERROR');
    }
  }

  /**
   * Process workflow rules for an application
   */
  async processApplication(applicationData) {
    const supabase = getSupabase();
    
    try {
      // Get all active workflow rules ordered by priority
      const { data: rules, error: rulesError } = await supabase
        .from('workflow_rules')
        .select(`
          *,
          workflow_conditions(*),
          workflow_actions(*)
        `)
        .eq('is_active', true)
        .order('priority', { ascending: false });
      
      if (rulesError) {
        console.error('Error fetching workflow rules:', rulesError);
        return { success: false, error: rulesError.message };
      }
      
      const executionResults = [];
      
      // Process each rule
      for (const rule of rules) {
        try {
          const conditionsMet = this.evaluateConditions(rule.workflow_conditions, applicationData);
          
          let actionResults = [];
          if (conditionsMet && rule.workflow_actions.length > 0) {
            actionResults = await this.executeActions(rule.workflow_actions, applicationData, rule.id);
          }
          
          // Log execution
          const executionData = {
            application_id: applicationData.id,
            rule_id: rule.id,
            conditions_met: conditionsMet,
            action_taken: conditionsMet ? 'actions_executed' : 'no_action',
            execution_data: {
              rule_name: rule.name,
              conditions_evaluated: rule.workflow_conditions.length,
              actions_executed: actionResults.length,
              action_results: actionResults
            }
          };
          
          const { error: logError } = await supabase
            .from('workflow_executions')
            .insert(executionData);
          
          if (logError) {
            console.error('Error logging workflow execution:', logError);
          }
          
          executionResults.push({
            rule_id: rule.id,
            rule_name: rule.name,
            conditions_met: conditionsMet,
            actions_executed: actionResults.length,
            action_results: actionResults
          });
          
        } catch (error) {
          console.error(`Error processing rule ${rule.id}:`, error);
          executionResults.push({
            rule_id: rule.id,
            rule_name: rule.name,
            error: error.message
          });
        }
      }
      
      return {
        success: true,
        application_id: applicationData.id,
        rules_processed: rules.length,
        execution_results: executionResults
      };
      
    } catch (error) {
      console.error('Error in workflow processing:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Test a rule against application data without executing actions
   */
  async testRule(ruleId, applicationData) {
    const supabase = getSupabase();
    
    try {
      const { data: rule, error } = await supabase
        .from('workflow_rules')
        .select(`
          *,
          workflow_conditions(*),
          workflow_actions(*)
        `)
        .eq('id', ruleId)
        .single();
      
      if (error) {
        return { success: false, error: error.message };
      }
      
      const conditionsMet = this.evaluateConditions(rule.workflow_conditions, applicationData);
      
      return {
        success: true,
        rule_id: ruleId,
        rule_name: rule.name,
        conditions_met: conditionsMet,
        conditions_evaluated: rule.workflow_conditions.map(condition => ({
          field_name: condition.field_name,
          operator: condition.operator,
          value: condition.value,
          field_value: this.getFieldValue(applicationData, condition.field_name),
          result: this.evaluateCondition(condition, applicationData)
        })),
        actions_that_would_execute: conditionsMet ? rule.workflow_actions : []
      };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new WorkflowEngine();