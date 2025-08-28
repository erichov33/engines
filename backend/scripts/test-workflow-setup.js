const { getSupabase } = require('../config/supabase');

async function testWorkflowSetup() {
  const supabase = getSupabase();
  
  console.log('🔍 Testing workflow table setup...');
  
  try {
    // Test workflow_rules table
    const { data: rules, error: rulesError } = await supabase
      .from('workflow_rules')
      .select('id, name, is_active')
      .limit(5);
    
    if (rulesError) {
      console.log('❌ Workflow tables not found!');
      console.log('\n📋 SETUP REQUIRED:');
      console.log('\n1. Go to your Supabase Dashboard: https://supabase.com/dashboard');
      console.log('2. Select your project');
      console.log('3. Navigate to SQL Editor');
      console.log('4. Copy the contents of: /scripts/workflow-complete-schema.sql');
      console.log('5. Paste and execute the SQL');
      console.log('6. Run this test again: node scripts/test-workflow-setup.js');
      console.log('\n⚠️  The Workflow Builder will not work until tables are created!');
      return false;
    }
    
    console.log('✅ Workflow tables found!');
    console.log(`📊 Found ${rules?.length || 0} workflow rules`);
    
    if (rules && rules.length > 0) {
      console.log('\n📋 Existing Rules:');
      rules.forEach(rule => {
        console.log(`  - ${rule.name} (${rule.is_active ? 'Active' : 'Inactive'})`);
      });
    }
    
    // Test conditions table
    const { data: conditions, error: conditionsError } = await supabase
      .from('workflow_conditions')
      .select('id')
      .limit(1);
    
    if (conditionsError) {
      console.log('❌ workflow_conditions table not accessible:', conditionsError.message);
      return false;
    }
    
    // Test actions table
    const { data: actions, error: actionsError } = await supabase
      .from('workflow_actions')
      .select('id')
      .limit(1);
    
    if (actionsError) {
      console.log('❌ workflow_actions table not accessible:', actionsError.message);
      return false;
    }
    
    // Test executions table
    const { data: executions, error: executionsError } = await supabase
      .from('workflow_executions')
      .select('id')
      .limit(1);
    
    if (executionsError) {
      console.log('❌ workflow_executions table not accessible:', executionsError.message);
      return false;
    }
    
    console.log('✅ All workflow tables are accessible!');
    console.log('🚀 Workflow Builder should now work properly!');
    return true;
    
  } catch (error) {
    console.error('❌ Error testing workflow setup:', error.message);
    console.log('\n📋 Please ensure:');
    console.log('1. Supabase connection is working');
    console.log('2. Environment variables are set correctly');
    console.log('3. Workflow tables have been created in Supabase');
    return false;
  }
}

if (require.main === module) {
  testWorkflowSetup().then(success => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = { testWorkflowSetup };