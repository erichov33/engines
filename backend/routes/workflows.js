const express = require('express');
const { getSupabase } = require('../config/supabase');
const { authenticateToken } = require('../middleware/auth');
const workflowEngine = require('../services/workflowEngine');
const { AppError } = require('../middleware/errorHandler');
const riskScoringEngine = require('../services/riskScoringEngine');
const router = express.Router();

// Get all workflow rules
router.get('/rules', async (req, res) => {
  try {
    const supabase = getSupabase();
    
    const { data: rules, error } = await supabase
      .from('workflow_rules')
      .select(`
        *,
        workflow_conditions(*),
        workflow_actions(*)
      `)
      .order('priority', { ascending: false });
    
    if (error) {
      console.error('Error fetching workflow rules:', error);
      return res.status(500).json({ error: 'Failed to fetch workflow rules' });
    }
    
    res.json({ rules });
  } catch (error) {
    console.error('Error in GET /rules:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a specific workflow rule
router.get('/rules/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabase();
    
    const { data: rule, error } = await supabase
      .from('workflow_rules')
      .select(`
        *,
        workflow_conditions(*),
        workflow_actions(*)
      `)
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('Error fetching workflow rule:', error);
      return res.status(404).json({ error: 'Workflow rule not found' });
    }
    
    res.json({ rule });
  } catch (error) {
    console.error('Error in GET /rules/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new workflow rule
router.post('/rules', authenticateToken, async (req, res) => {
  try {
    const { name, description, conditions, actions, priority = 0 } = req.body;
    const supabase = getSupabase();
    
    // Validate required fields
    if (!name || !conditions || !actions) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, conditions, actions' 
      });
    }
    
    // Create the workflow rule
    const { data: rule, error: ruleError } = await supabase
      .from('workflow_rules')
      .insert({
        name,
        description,
        priority,
        created_by: req.user.id,
        is_active: true
      })
      .select()
      .single();
    
    if (ruleError) {
      console.error('Error creating workflow rule:', ruleError);
      return res.status(500).json({ error: 'Failed to create workflow rule' });
    }
    
    // Create conditions
    const conditionsToInsert = conditions.map(condition => ({
      rule_id: rule.id,
      field_name: condition.field_name,
      operator: condition.operator,
      value: condition.value,
      condition_group: condition.condition_group || 0
    }));
    
    const { error: conditionsError } = await supabase
      .from('workflow_conditions')
      .insert(conditionsToInsert);
    
    if (conditionsError) {
      console.error('Error creating workflow conditions:', conditionsError);
      // Rollback rule creation
      await supabase.from('workflow_rules').delete().eq('id', rule.id);
      return res.status(500).json({ error: 'Failed to create workflow conditions' });
    }
    
    // Create actions
    const actionsToInsert = actions.map(action => ({
      rule_id: rule.id,
      action_type: action.action_type,
      action_data: action.action_data || {}
    }));
    
    const { error: actionsError } = await supabase
      .from('workflow_actions')
      .insert(actionsToInsert);
    
    if (actionsError) {
      console.error('Error creating workflow actions:', actionsError);
      // Rollback rule and conditions creation
      await supabase.from('workflow_conditions').delete().eq('rule_id', rule.id);
      await supabase.from('workflow_rules').delete().eq('id', rule.id);
      return res.status(500).json({ error: 'Failed to create workflow actions' });
    }
    
    // Fetch the complete rule with conditions and actions
    const { data: completeRule, error: fetchError } = await supabase
      .from('workflow_rules')
      .select(`
        *,
        workflow_conditions(*),
        workflow_actions(*)
      `)
      .eq('id', rule.id)
      .single();
    
    if (fetchError) {
      console.error('Error fetching complete rule:', fetchError);
      return res.status(500).json({ error: 'Rule created but failed to fetch complete data' });
    }
    
    res.status(201).json({ rule: completeRule });
  } catch (error) {
    console.error('Error in POST /rules:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a workflow rule
router.put('/rules/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, conditions, actions, priority, is_active } = req.body;
    const supabase = getSupabase();
     
     // Update the workflow rule
    const { data: rule, error: ruleError } = await supabase
      .from('workflow_rules')
      .update({
        name,
        description,
        priority,
        is_active,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (ruleError) {
      console.error('Error updating workflow rule:', ruleError);
      return res.status(404).json({ error: 'Workflow rule not found or update failed' });
    }
    
    // If conditions are provided, update them
    if (conditions) {
      // Delete existing conditions
      await supabase.from('workflow_conditions').delete().eq('rule_id', id);
      
      // Insert new conditions
      const conditionsToInsert = conditions.map(condition => ({
        rule_id: parseInt(id),
        field_name: condition.field_name,
        operator: condition.operator,
        value: condition.value,
        condition_group: condition.condition_group || 0
      }));
      
      const { error: conditionsError } = await supabase
        .from('workflow_conditions')
        .insert(conditionsToInsert);
      
      if (conditionsError) {
        console.error('Error updating workflow conditions:', conditionsError);
        return res.status(500).json({ error: 'Failed to update workflow conditions' });
      }
    }
    
    // If actions are provided, update them
    if (actions) {
      // Delete existing actions
      await supabase.from('workflow_actions').delete().eq('rule_id', id);
      
      // Insert new actions
      const actionsToInsert = actions.map(action => ({
        rule_id: parseInt(id),
        action_type: action.action_type,
        action_data: action.action_data || {}
      }));
      
      const { error: actionsError } = await supabase
        .from('workflow_actions')
        .insert(actionsToInsert);
      
      if (actionsError) {
        console.error('Error updating workflow actions:', actionsError);
        return res.status(500).json({ error: 'Failed to update workflow actions' });
      }
    }
    
    // Fetch the complete updated rule
    const { data: completeRule, error: fetchError } = await supabase
      .from('workflow_rules')
      .select(`
        *,
        workflow_conditions(*),
        workflow_actions(*)
      `)
      .eq('id', id)
      .single();
    
    if (fetchError) {
      console.error('Error fetching updated rule:', fetchError);
      return res.status(500).json({ error: 'Rule updated but failed to fetch complete data' });
    }
    
    res.json({ rule: completeRule });
  } catch (error) {
    console.error('Error in PUT /rules/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a workflow rule
router.delete('/rules/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabase();
     
     // Delete the workflow rule (conditions and actions will be deleted via CASCADE)
    const { error } = await supabase
      .from('workflow_rules')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error deleting workflow rule:', error);
      return res.status(404).json({ error: 'Workflow rule not found or delete failed' });
    }
    
    res.json({ message: 'Workflow rule deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /rules/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle workflow rule active status
router.patch('/rules/:id/toggle', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabase();
     
     // Get current status
    const { data: currentRule, error: fetchError } = await supabase
      .from('workflow_rules')
      .select('is_active')
      .eq('id', id)
      .single();
    
    if (fetchError) {
      console.error('Error fetching workflow rule:', fetchError);
      return res.status(404).json({ error: 'Workflow rule not found' });
    }
    
    // Toggle the status
    const { data: rule, error: updateError } = await supabase
      .from('workflow_rules')
      .update({ 
        is_active: !currentRule.is_active,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (updateError) {
      console.error('Error toggling workflow rule:', updateError);
      return res.status(500).json({ error: 'Failed to toggle workflow rule status' });
    }
    
    res.json({ rule });
  } catch (error) {
    console.error('Error in PATCH /rules/:id/toggle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get workflow execution history
router.get('/executions', authenticateToken, async (req, res) => {
  try {
    const { application_id, rule_id, limit = 50 } = req.query;
    const supabase = getSupabase();
     
     let query = supabase
      .from('workflow_executions')
      .select(`
        *,
        workflow_rules(name),
        applications(reference_number, customer_name)
      `)
      .order('executed_at', { ascending: false })
      .limit(parseInt(limit));
    
    if (application_id) {
      query = query.eq('application_id', application_id);
    }
    
    if (rule_id) {
      query = query.eq('rule_id', rule_id);
    }
    
    const { data: executions, error } = await query;
    
    if (error) {
      console.error('Error fetching workflow executions:', error);
      return res.status(500).json({ error: 'Failed to fetch workflow executions' });
    }
    
    res.json({ executions });
  } catch (error) {
    console.error('Error in GET /executions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process workflow rules for a specific application
router.post('/process/:applicationId', authenticateToken, async (req, res) => {
  try {
    const { applicationId } = req.params;
    const supabase = getSupabase();
     
     // Get application data
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();
    
    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    // Process workflow rules
    const result = await workflowEngine.processApplication(application);
    
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error in POST /process/:applicationId:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Test a rule against an application without executing actions
router.post('/test/:ruleId', async (req, res) => {
  try {
    const { ruleId } = req.params;
    const { applicationData } = req.body;
    
    if (!applicationData) {
      return res.status(400).json({ error: 'Application data is required' });
    }
    
    const result = await workflowEngine.testRule(ruleId, applicationData);
    
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error in POST /test/:ruleId:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available field names for rule building
router.get('/fields', async (req, res) => {
  try {
    // Define available fields that can be used in workflow conditions
    const availableFields = [
      { name: 'status', label: 'Application Status', type: 'string' },
      { name: 'loan_amount', label: 'Loan Amount', type: 'number' },
      { name: 'loan_term', label: 'Loan Term (months)', type: 'number' },
      { name: 'customer_name', label: 'Customer Name', type: 'string' },
      { name: 'email', label: 'Email', type: 'string' },
      { name: 'phone', label: 'Phone', type: 'string' },
      { name: 'employment_status', label: 'Employment Status', type: 'string' },
      { name: 'annual_income', label: 'Annual Income', type: 'number' },
      { name: 'credit_score', label: 'Credit Score', type: 'number' },
      { name: 'debt_to_income_ratio', label: 'Debt to Income Ratio', type: 'number' },
      { name: 'collateral_value', label: 'Collateral Value', type: 'number' },
      { name: 'score', label: 'Application Score', type: 'number' },
      { name: 'priority', label: 'Priority', type: 'string' },
      { name: 'created_at', label: 'Created Date', type: 'date' },
      { name: 'updated_at', label: 'Updated Date', type: 'date' }
    ];
    
    res.json({ fields: availableFields });
  } catch (error) {
    console.error('Error in GET /fields:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available operators for rule building
router.get('/operators', async (req, res) => {
  try {
    const operators = [
      { value: 'equals', label: 'Equals', types: ['string', 'number', 'date'] },
      { value: 'not_equals', label: 'Not Equals', types: ['string', 'number', 'date'] },
      { value: 'greater_than', label: 'Greater Than', types: ['number', 'date'] },
      { value: 'less_than', label: 'Less Than', types: ['number', 'date'] },
      { value: 'greater_equal', label: 'Greater Than or Equal', types: ['number', 'date'] },
      { value: 'less_equal', label: 'Less Than or Equal', types: ['number', 'date'] },
      { value: 'contains', label: 'Contains', types: ['string'] },
      { value: 'not_contains', label: 'Does Not Contain', types: ['string'] },
      { value: 'starts_with', label: 'Starts With', types: ['string'] },
      { value: 'ends_with', label: 'Ends With', types: ['string'] },
      { value: 'in', label: 'In List', types: ['string', 'number'] },
      { value: 'not_in', label: 'Not In List', types: ['string', 'number'] },
      { value: 'is_empty', label: 'Is Empty', types: ['string'] },
      { value: 'is_not_empty', label: 'Is Not Empty', types: ['string'] }
    ];
    
    res.json({ operators });
  } catch (error) {
    console.error('Error in GET /operators:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available action types for rule building
router.get('/actions', authenticateToken, async (req, res) => {
  try {
    const actionTypes = [
      {
        value: 'update_status',
        label: 'Update Status',
        description: 'Change the application status',
        parameters: [
          { name: 'status', label: 'New Status', type: 'select', options: ['pending', 'approved', 'rejected', 'under_review', 'pending_verification'] }
        ]
      },
      {
        value: 'set_priority',
        label: 'Set Priority',
        description: 'Set application priority level',
        parameters: [
          { name: 'priority', label: 'Priority Level', type: 'select', options: ['low', 'medium', 'high', 'urgent'] }
        ]
      },
      {
        value: 'assign_reviewer',
        label: 'Assign Reviewer',
        description: 'Assign application to a specific reviewer',
        parameters: [
          { name: 'reviewer_id', label: 'Reviewer ID', type: 'text' }
        ]
      },
      {
        value: 'add_note',
        label: 'Add Note',
        description: 'Add a note to the application',
        parameters: [
          { name: 'note', label: 'Note Text', type: 'textarea' }
        ]
      },
      {
        value: 'send_notification',
        label: 'Send Notification',
        description: 'Send notification to customer or staff',
        parameters: [
          { name: 'message', label: 'Message', type: 'textarea' },
          { name: 'recipient', label: 'Recipient', type: 'select', options: ['customer', 'staff'] }
        ]
      },
      {
        value: 'calculate_score',
        label: 'Calculate Score',
        description: 'Recalculate application score',
        parameters: []
      },
      {
        value: 'calculate_risk_score',
        label: 'Calculate Risk Score',
        description: 'Calculate risk score for the application',
        parameters: []
      },
      {
        value: 'set_risk_tier',
        label: 'Set Risk Tier',
        description: 'Set the risk tier for the application',
        parameters: [
          { name: 'risk_tier', label: 'Risk Tier', type: 'select', options: ['low', 'medium', 'high'] }
        ]
      },
      {
        value: 'require_additional_docs',
        label: 'Require Additional Documents',
        description: 'Request additional documentation from customer',
        parameters: [
          { name: 'documents', label: 'Required Documents', type: 'textarea' }
        ]
      },
      {
        value: 'flag_application',
        label: 'Flag Application',
        description: 'Flag application for manual review',
        parameters: [
          { name: 'flag_type', label: 'Flag Type', type: 'select', options: ['risk', 'fraud', 'incomplete', 'review'] },
          { name: 'reason', label: 'Reason', type: 'textarea' }
        ]
      },
      {
        value: 'calculate_liquidity_score',
        label: 'Calculate Liquidity Score',
        description: 'Calculate liquidity score for the application',
        parameters: []
      },
      {
        value: 'set_liquidity_tier',
        label: 'Set Liquidity Tier',
        description: 'Set the liquidity tier for the application',
        parameters: [
          { name: 'liquidity_tier', label: 'Liquidity Tier', type: 'select', options: ['green', 'yellow', 'red'] }
        ]
      },
      {
        value: 'calculate_comprehensive_assessment',
        label: 'Calculate Comprehensive Assessment',
        description: 'Calculate both risk and liquidity scores for complete assessment',
        parameters: []
      },
      {
        value: 'calculate_affordability_score',
        label: 'Calculate Affordability Score',
        description: 'Calculate affordability score for the application',
        parameters: []
      },
      {
        value: 'set_affordability_tier',
        label: 'Set Affordability Tier',
        description: 'Set the affordability tier for the application',
        parameters: [
          { name: 'affordability_tier', label: 'Affordability Tier', type: 'select', options: ['green', 'yellow', 'red'] }
        ]
      }
    ];
    
    res.json({ actionTypes });
  } catch (error) {
    console.error('Error in GET /actions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Calculate risk score for an application
router.post('/risk-score/:applicationId', async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const supabase = getSupabase();
     
     // Get application data
     const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();
    
    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    
    // Get transaction data
    const { data: transactions, error: transError } = await supabase
      .from('financial_transactions')
      .select('*')
      .eq('application_id', applicationId)
      .order('transaction_date', { ascending: true });
    
    if (transError) {
      console.error('Error fetching transactions:', transError);
      return res.status(500).json({ error: 'Failed to fetch transaction data' });
    }
    
    // Calculate risk score
    const riskAssessment = await riskScoringEngine.calculateRiskScore(application, transactions || []);
    
    // Save assessment
    const { data: savedAssessment, error: saveError } = await supabase
      .from('risk_assessments')
      .insert({
        application_id: applicationId,
        risk_score: riskAssessment.score,
        risk_tier: riskAssessment.tier,
        risk_level: riskAssessment.riskLevel,
        risk_percentage: riskAssessment.percentage,
        financial_metrics: JSON.stringify(riskAssessment.metrics),
        evaluations: JSON.stringify(riskAssessment.evaluations),
        assessment_date: riskAssessment.timestamp
      })
      .select()
      .single();
    
    if (saveError) {
      console.error('Error saving risk assessment:', saveError);
      return res.status(500).json({ error: 'Failed to save risk assessment' });
    }
    
    res.json({
      success: true,
      assessment_id: savedAssessment.id,
      risk_assessment: riskAssessment
    });
    
  } catch (error) {
    next(error);
  }
});

// Get risk assessment for an application
router.get('/risk-assessment/:applicationId', authenticateToken, async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const supabase = getSupabase();
     
     const { data: assessment, error } = await supabase
      .from('risk_assessments')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !assessment) {
      return res.status(404).json({ error: 'No risk assessment found for this application' });
    }
    
    res.json({ assessment });
    
  } catch (error) {
    next(error);
  }
});

// Get risk thresholds and configuration
router.get('/risk-config', async (req, res, next) => {
  try {
    const supabase = getSupabase();
     
     const [thresholdsResult, metricsResult, tiersResult] = await Promise.all([
      supabase.from('risk_thresholds').select('*').eq('is_active', true),
      supabase.from('risk_metrics').select('*').eq('is_active', true),
      supabase.from('risk_score_tiers').select('*').eq('is_active', true)
    ]);
    
    if (thresholdsResult.error || metricsResult.error || tiersResult.error) {
      console.error('Error fetching risk config:', {
        thresholds: thresholdsResult.error,
        metrics: metricsResult.error,
        tiers: tiersResult.error
      });
      return res.status(500).json({ error: 'Failed to fetch risk configuration' });
    }
    
    res.json({
      thresholds: thresholdsResult.data || [],
      metrics: metricsResult.data || [],
      tiers: tiersResult.data || []
    });
    
  } catch (error) {
    next(error);
  }
});

// Get simple explanation for risk assessment
router.get('/risk-explanation/:applicationId', async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const supabase = getSupabase();
     
     const { data: assessment, error } = await supabase
       .from('risk_assessments')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !assessment) {
      return res.status(404).json({ error: 'No risk assessment found' });
    }
    
    // Get simple explanations
    const explanations = riskScoringEngine.getSimpleExplanation(assessment);
    
    res.json({
      explanations,
      tier: assessment.risk_tier,
      score: assessment.risk_score,
      percentage: assessment.risk_percentage
    });
    
  } catch (error) {
    next(error);
  }
});

// Calculate liquidity score for an application
router.post('/liquidity-score/:applicationId', authenticateToken, async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    
    // Get application data
    const supabase = getSupabase();
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Get transaction data (mock for now - replace with actual transaction fetching)
    const { data: transactions, error: txError } = await supabase
      .from('financial_transactions')
      .select('*')
      .eq('application_id', applicationId)
      .order('transaction_date', { ascending: true });

    if (txError) {
      console.error('Error fetching transactions:', txError);
      // Continue with empty transactions array if no transactions found
    }

    // Calculate liquidity score
    const liquidityAssessment = await riskScoringEngine.calculateLiquidityScore(
      application, 
      transactions || []
    );

    // Save assessment to database
    const assessmentId = await riskScoringEngine.saveLiquidityAssessment(liquidityAssessment);
    liquidityAssessment.id = assessmentId;

    res.json({
      success: true,
      assessment: liquidityAssessment
    });
  } catch (error) {
    console.error('Error calculating liquidity score:', error);
    next(new AppError('Failed to calculate liquidity score', 500, 'LIQUIDITY_SCORING_ERROR'));
  }
});

// Get liquidity assessment for an application
router.get('/liquidity-assessment/:applicationId', authenticateToken, async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    
    const supabase = getSupabase();
    const { data: assessment, error } = await supabase
      .from('liquidity_assessments')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !assessment) {
      return res.status(404).json({ error: 'Liquidity assessment not found' });
    }

    // Parse evaluations JSON
    if (assessment.evaluations && typeof assessment.evaluations === 'string') {
      assessment.evaluations = JSON.parse(assessment.evaluations);
    }

    res.json({ assessment });
  } catch (error) {
    console.error('Error getting liquidity assessment:', error);
    next(new AppError('Failed to get liquidity assessment', 500, 'LIQUIDITY_ASSESSMENT_ERROR'));
  }
});

// Get liquidity configuration (thresholds and tiers)
router.get('/liquidity-config', authenticateToken, async (req, res, next) => {
  try {
    const supabase = getSupabase();
    
    // Get liquidity thresholds
    const { data: thresholds, error: thresholdError } = await supabase
      .from('liquidity_thresholds')
      .select('*');

    // Get liquidity score tiers
    const { data: tiers, error: tierError } = await supabase
      .from('liquidity_score_tiers')
      .select('*')
      .order('min_score', { ascending: false });

    if (thresholdError || tierError) {
      console.error('Error fetching liquidity config:', { thresholdError, tierError });
      return res.status(500).json({ error: 'Failed to fetch liquidity configuration' });
    }

    res.json({
      thresholds: thresholds || [],
      tiers: tiers || []
    });
  } catch (error) {
    console.error('Error in liquidity config:', error);
    next(new AppError('Failed to get liquidity configuration', 500, 'LIQUIDITY_CONFIG_ERROR'));
  }
});

// Affordability Score Endpoints
router.post('/affordability-score/:applicationId', async (req, res, next) => {
  try {
    const { applicationId } = req.params;

    if (!applicationId) {
      return res.status(400).json({ error: 'Application ID is required' });
    }

    // Get application data
    const supabase = getSupabase();
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Get transaction data
    const { data: transactions, error: txError } = await supabase
      .from('financial_transactions')
      .select('*')
      .eq('application_id', applicationId)
      .order('transaction_date', { ascending: true });

    if (txError) {
      console.error('Error fetching transactions:', txError);
      // Continue with empty transactions array if no transactions found
    }

    // Calculate affordability score
    const affordabilityAssessment = await riskScoringEngine.calculateAffordabilityScore(application, transactions || []);
    
    // Save assessment to database
    const assessmentId = await riskScoringEngine.saveAffordabilityAssessment(affordabilityAssessment);
    affordabilityAssessment.assessmentId = assessmentId;

    res.json(affordabilityAssessment);
  } catch (error) {
    console.error('Error calculating affordability score:', error);
    next(error);
  }
});

// Get affordability assessment by application ID
router.get('/affordability-assessment/:applicationId', async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const supabase = getSupabase();
    
    const { data: assessment, error } = await supabase
      .from('affordability_assessments')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!assessment) {
      return res.status(404).json({ error: 'No affordability assessment found for this application' });
    }

    res.json(assessment);
  } catch (error) {
    console.error('Error fetching affordability assessment:', error);
    next(error);
  }
});

// Get affordability configuration
router.get('/affordability-config', async (req, res, next) => {
  try {
    const supabase = getSupabase();
    
    const [thresholdsResult, tiersResult] = await Promise.all([
      supabase.from('affordability_thresholds').select('*'),
      supabase.from('affordability_score_tiers').select('*')
    ]);

    if (thresholdsResult.error) {
      throw thresholdsResult.error;
    }
    
    if (tiersResult.error) {
      throw tiersResult.error;
    }

    res.json({
      thresholds: thresholdsResult.data,
      tiers: tiersResult.data
    });
  } catch (error) {
    console.error('Error fetching affordability config:', error);
    next(error);
  }
});

// Calculate comprehensive assessment (both risk and liquidity)
router.post('/comprehensive-assessment/:applicationId', authenticateToken, async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    
    // Get application data
    const supabase = getSupabase();
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Get transaction data
    const { data: transactions, error: txError } = await supabase
      .from('financial_transactions')
      .select('*')
      .eq('application_id', applicationId)
      .order('transaction_date', { ascending: true });

    if (txError) {
      console.error('Error fetching transactions:', txError);
    }

    // Calculate comprehensive assessment (risk + liquidity + affordability)
    const comprehensiveAssessment = await riskScoringEngine.calculateComprehensiveAssessment(
      application, 
      transactions || []
    );

    // Save all assessments to database
    const riskAssessmentId = await riskScoringEngine.saveRiskAssessment(comprehensiveAssessment.riskAssessment);
    const liquidityAssessmentId = await riskScoringEngine.saveLiquidityAssessment(comprehensiveAssessment.liquidityAssessment);
    const affordabilityAssessmentId = await riskScoringEngine.saveAffordabilityAssessment(comprehensiveAssessment.affordabilityAssessment);
    
    comprehensiveAssessment.riskAssessment.id = riskAssessmentId;
    comprehensiveAssessment.liquidityAssessment.id = liquidityAssessmentId;
    comprehensiveAssessment.affordabilityAssessment.id = affordabilityAssessmentId;

    res.json({
      success: true,
      assessment: comprehensiveAssessment
    });
  } catch (error) {
    console.error('Error calculating comprehensive assessment:', error);
    next(new AppError('Failed to calculate comprehensive assessment', 500, 'COMPREHENSIVE_ASSESSMENT_ERROR'));
  }
});

module.exports = router;