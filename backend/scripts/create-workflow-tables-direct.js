const { getSupabase } = require('../config/supabase');

async function createWorkflowTablesDirect() {
  const supabase = getSupabase();
  
  try {
    console.log('🔧 Creating workflow tables directly...');
    
    // Create workflow_rules table
    console.log('Creating workflow_rules table...');
    const { error: rulesError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS workflow_rules (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          is_active BOOLEAN DEFAULT true,
          priority INTEGER DEFAULT 0,
          created_by UUID,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });
    
    if (rulesError) {
      console.log('Rules table might already exist or using direct query...');
    }
    
    // Create workflow_conditions table
    console.log('Creating workflow_conditions table...');
    const { error: conditionsError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS workflow_conditions (
          id SERIAL PRIMARY KEY,
          rule_id INTEGER REFERENCES workflow_rules(id) ON DELETE CASCADE,
          field_name VARCHAR(100) NOT NULL,
          operator VARCHAR(20) NOT NULL,
          value TEXT NOT NULL,
          condition_group INTEGER DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });
    
    if (conditionsError) {
      console.log('Conditions table might already exist or using direct query...');
    }
    
    // Create workflow_actions table
    console.log('Creating workflow_actions table...');
    const { error: actionsError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS workflow_actions (
          id SERIAL PRIMARY KEY,
          rule_id INTEGER REFERENCES workflow_rules(id) ON DELETE CASCADE,
          action_type VARCHAR(50) NOT NULL,
          action_data JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });
    
    if (actionsError) {
      console.log('Actions table might already exist or using direct query...');
    }
    
    // Create workflow_executions table
    console.log('Creating workflow_executions table...');
    const { error: executionsError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS workflow_executions (
          id SERIAL PRIMARY KEY,
          application_id INTEGER,
          rule_id INTEGER REFERENCES workflow_rules(id),
          conditions_met BOOLEAN NOT NULL,
          action_taken VARCHAR(100),
          execution_data JSONB,
          executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });
    
    if (executionsError) {
      console.log('Executions table might already exist or using direct query...');
    }
    
    // Create indexes
    console.log('Creating indexes...');
    await supabase.rpc('exec', {
      sql: `
        CREATE INDEX IF NOT EXISTS idx_workflow_rules_active ON workflow_rules(is_active, priority);
        CREATE INDEX IF NOT EXISTS idx_workflow_conditions_rule ON workflow_conditions(rule_id);
        CREATE INDEX IF NOT EXISTS idx_workflow_actions_rule ON workflow_actions(rule_id);
        CREATE INDEX IF NOT EXISTS idx_workflow_executions_app ON workflow_executions(application_id);
        CREATE INDEX IF NOT EXISTS idx_workflow_executions_rule ON workflow_executions(rule_id);
      `
    });
    
    // Test table access
    console.log('Testing table access...');
    const { data: testData, error: testError } = await supabase
      .from('workflow_rules')
      .select('id')
      .limit(1);
    
    if (testError) {
      console.error('❌ Tables not accessible:', testError.message);
      console.log('\n📋 Manual Setup Required:');
      console.log('1. Go to your Supabase dashboard');
      console.log('2. Navigate to SQL Editor');
      console.log('3. Copy and paste the contents of workflow-schema.sql');
      console.log('4. Execute the SQL to create the tables');
      return false;
    }
    
    console.log('✅ Workflow tables created and accessible!');
    
    // Insert sample data if tables are empty
    const { data: existingRules } = await supabase
      .from('workflow_rules')
      .select('id')
      .limit(1);
    
    if (!existingRules || existingRules.length === 0) {
      console.log('🔧 Inserting sample workflow rules...');
      
      const { data: rules, error: insertError } = await supabase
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
      
      if (insertError) {
        console.error('Error inserting sample rules:', insertError);
      } else {
        console.log('✅ Sample workflow rules created:', rules?.length || 0);
        
        // Insert sample conditions and actions
        if (rules && rules.length > 0) {
          // Conditions for rule 1 (High Income Auto Approval)
          await supabase.from('workflow_conditions').insert([
            { rule_id: rules[0].id, field_name: 'monthly_income', operator: 'greater_than', value: '10000', condition_group: 0 },
            { rule_id: rules[0].id, field_name: 'loan_amount', operator: 'less_than', value: '50000', condition_group: 0 },
            { rule_id: rules[0].id, field_name: 'employment_status', operator: 'in', value: 'employed,self_employed', condition_group: 0 }
          ]);
          
          await supabase.from('workflow_actions').insert([
            { rule_id: rules[0].id, action_type: 'update_status', action_data: { status: 'approved', reason: 'High income, low risk profile' } }
          ]);
          
          // Conditions for rule 2 (Low Risk Business Loan)
          await supabase.from('workflow_conditions').insert([
            { rule_id: rules[1].id, field_name: 'loan_amount', operator: 'less_than', value: '25000', condition_group: 0 },
            { rule_id: rules[1].id, field_name: 'employment_status', operator: 'equals', value: 'employed', condition_group: 0 }
          ]);
          
          await supabase.from('workflow_actions').insert([
            { rule_id: rules[1].id, action_type: 'update_status', action_data: { status: 'approved', reason: 'Low amount business loan for employed applicant' } }
          ]);
          
          // Conditions for rule 3 (High Risk Rejection)
          await supabase.from('workflow_conditions').insert([
            { rule_id: rules[2].id, field_name: 'debt_to_income_ratio', operator: 'greater_than', value: '10', condition_group: 0 }
          ]);
          
          await supabase.from('workflow_actions').insert([
            { rule_id: rules[2].id, action_type: 'update_status', action_data: { status: 'rejected', reason: 'Debt to income ratio too high' } }
          ]);
          
          console.log('✅ Sample conditions and actions created!');
        }
      }
    }
    
    console.log('✅ Workflow automation system setup complete!');
    return true;
    
  } catch (error) {
    console.error('❌ Error setting up workflow tables:', error);
    return false;
  }
}

if (require.main === module) {
  createWorkflowTablesDirect();
}

module.exports = { createWorkflowTablesDirect };