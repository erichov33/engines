const { getSupabase } = require('../config/supabase');

async function createWorkflowTables() {
  try {
    const supabase = getSupabase();
    
    console.log('🔧 Setting up workflow automation system...');
    console.log('Note: Tables will be created via Supabase dashboard or migration scripts.');
    console.log('For now, we\'ll test table access and insert sample data...');
    
    // Test if tables exist by trying to query them
    const { data: existingRules, error: testError } = await supabase
      .from('workflow_rules')
      .select('id')
      .limit(1);
    
    if (testError) {
      console.log('⚠️  Workflow tables don\'t exist yet. Please create them manually in Supabase dashboard.');
      console.log('Use the SQL from workflow-schema.sql file.');
      return;
    }
    
    console.log('✅ Workflow tables already exist!');
    
    // Insert sample data
    console.log('🔧 Inserting sample workflow rules...');
    
    // Insert sample rules
    const { data: rules, error: insertRulesError } = await supabase
      .from('workflow_rules')
      .insert([
        {
          name: 'High Income Auto Approval',
          description: 'Automatically approve applications with monthly income > $10,000 and loan amount < $50,000',
          is_active: true,
          priority: 100
        },
        {
          name: 'Low Risk Business Loan',
          description: 'Auto approve business loans under $25,000 for employed applicants',
          is_active: true,
          priority: 90
        },
        {
          name: 'High Risk Rejection',
          description: 'Automatically reject applications with very high loan-to-income ratio',
          is_active: true,
          priority: 200
        }
      ])
      .select();
    
    if (insertRulesError) {
      console.error('Error inserting sample rules:', insertRulesError);
      return;
    }
    
    console.log('✅ Sample workflow rules created:', rules.length);
    
    // Insert sample conditions and actions
    if (rules && rules.length > 0) {
      // Conditions for rule 1 (High Income Auto Approval)
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[0].id, field_name: 'monthly_income', operator: 'gt', value: '10000', condition_group: 0 },
        { rule_id: rules[0].id, field_name: 'loan_amount', operator: 'lt', value: '50000', condition_group: 0 },
        { rule_id: rules[0].id, field_name: 'employment_type', operator: 'in', value: '["employed", "self_employed"]', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        { rule_id: rules[0].id, action_type: 'auto_approve', action_data: { reason: 'High income, low risk profile', confidence: 0.95 } }
      ]);
      
      // Conditions for rule 2 (Low Risk Business Loan)
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[1].id, field_name: 'loan_amount', operator: 'lt', value: '25000', condition_group: 0 },
        { rule_id: rules[1].id, field_name: 'employment_type', operator: 'eq', value: 'employed', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        { rule_id: rules[1].id, action_type: 'auto_approve', action_data: { reason: 'Low amount business loan for employed applicant', confidence: 0.85 } }
      ]);
      
      // Conditions for rule 3 (High Risk Rejection)
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[2].id, field_name: 'loan_to_income_ratio', operator: 'gt', value: '10', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        { rule_id: rules[2].id, action_type: 'auto_reject', action_data: { reason: 'Loan amount exceeds 10x monthly income', confidence: 0.99 } }
      ]);
    }
    
    console.log('✅ Workflow automation system setup complete!');
    
  } catch (error) {
    console.error('❌ Error setting up workflow tables:', error);
  }
}

createWorkflowTables();