const { getSupabase } = require('../config/supabase');

/**
 * Create sample liquidity-based workflow rules
 * This demonstrates how the new liquidity scoring can be used in automated workflows
 */
async function createLiquidityWorkflowRules() {
  const supabase = getSupabase();
  
  try {
    console.log('🔄 Creating liquidity-based workflow rules...');
    
    // Create liquidity-focused workflow rules
    const { data: rules, error: insertRulesError } = await supabase
      .from('workflow_rules')
      .insert([
        {
          name: 'Strong Liquidity Auto Approval',
          description: 'Auto-approve applications with strong liquidity scores (Green tier)',
          is_active: true,
          priority: 150
        },
        {
          name: 'Poor Liquidity Review Required',
          description: 'Require manual review for applications with poor liquidity (Red tier)',
          is_active: true,
          priority: 180
        },
        {
          name: 'Comprehensive Assessment for Large Loans',
          description: 'Calculate both risk and liquidity scores for loans over $100,000',
          is_active: true,
          priority: 120
        },
        {
          name: 'Moderate Liquidity Additional Documentation',
          description: 'Request additional financial documents for moderate liquidity scores',
          is_active: true,
          priority: 110
        }
      ])
      .select();
    
    if (insertRulesError) {
      console.error('Error inserting liquidity workflow rules:', insertRulesError);
      return;
    }
    
    console.log('✅ Liquidity workflow rules created:', rules.length);
    
    // Insert conditions and actions for each rule
    if (rules && rules.length > 0) {
      
      // Rule 1: Strong Liquidity Auto Approval
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[0].id, field_name: 'liquidity_tier', operator: 'eq', value: 'GREEN', condition_group: 0 },
        { rule_id: rules[0].id, field_name: 'loan_amount', operator: 'lt', value: '75000', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        { 
          rule_id: rules[0].id, 
          action_type: 'update_status', 
          action_data: { status: 'approved', reason: 'Strong liquidity profile with low risk loan amount' } 
        },
        {
          rule_id: rules[0].id,
          action_type: 'add_note',
          action_data: { note: 'Auto-approved based on excellent liquidity metrics (Green tier)' }
        }
      ]);
      
      // Rule 2: Poor Liquidity Review Required
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[1].id, field_name: 'liquidity_tier', operator: 'eq', value: 'RED', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        { 
          rule_id: rules[1].id, 
          action_type: 'assign_reviewer', 
          action_data: { reviewer_type: 'senior_underwriter', priority: 'high' } 
        },
        {
          rule_id: rules[1].id,
          action_type: 'flag_application',
          action_data: { flag_type: 'risk', reason: 'Poor liquidity metrics require careful review' }
        },
        {
          rule_id: rules[1].id,
          action_type: 'add_note',
          action_data: { note: 'Flagged for manual review due to poor liquidity score (Red tier)' }
        }
      ]);
      
      // Rule 3: Comprehensive Assessment for Large Loans
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[2].id, field_name: 'loan_amount', operator: 'gte', value: '100000', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        {
          rule_id: rules[2].id,
          action_type: 'calculate_comprehensive_assessment',
          action_data: {}
        },
        {
          rule_id: rules[2].id,
          action_type: 'add_note',
          action_data: { note: 'Comprehensive risk and liquidity assessment completed for large loan amount' }
        }
      ]);
      
      // Rule 4: Moderate Liquidity Additional Documentation
      await supabase.from('workflow_conditions').insert([
        { rule_id: rules[3].id, field_name: 'liquidity_tier', operator: 'eq', value: 'YELLOW', condition_group: 0 },
        { rule_id: rules[3].id, field_name: 'loan_amount', operator: 'gte', value: '50000', condition_group: 0 }
      ]);
      
      await supabase.from('workflow_actions').insert([
        {
          rule_id: rules[3].id,
          action_type: 'require_additional_docs',
          action_data: { 
            documents: [
              'Recent 3 months bank statements',
              'Cash flow projection for next 6 months',
              'Business financial statements (if applicable)'
            ]
          }
        },
        {
          rule_id: rules[3].id,
          action_type: 'add_note',
          action_data: { note: 'Additional financial documentation requested due to moderate liquidity concerns' }
        }
      ]);
    }
    
    console.log('✅ Liquidity workflow rules setup complete!');
    console.log('\n📋 Created Rules:');
    console.log('1. Strong Liquidity Auto Approval - Auto-approve Green tier liquidity with loans < $75k');
    console.log('2. Poor Liquidity Review Required - Flag Red tier liquidity for manual review');
    console.log('3. Comprehensive Assessment for Large Loans - Full assessment for loans ≥ $100k');
    console.log('4. Moderate Liquidity Additional Documentation - Request docs for Yellow tier + loans ≥ $50k');
    
  } catch (error) {
    console.error('❌ Error setting up liquidity workflow rules:', error);
  }
}

// Run the script if called directly
if (require.main === module) {
  createLiquidityWorkflowRules()
    .then(() => {
      console.log('\n🎉 Liquidity workflow rules creation completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Failed to create liquidity workflow rules:', error);
      process.exit(1);
    });
}

module.exports = { createLiquidityWorkflowRules };