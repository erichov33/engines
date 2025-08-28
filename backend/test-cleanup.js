const { getSupabase } = require('./config/supabase');

async function testTableColumns() {
  try {
     console.log('Testing table structure...');
     const supabase = getSupabase();
     
     // First, try to select from the table to see what columns exist
     console.log('Attempting to select from audit_logs...');
     const { data, error } = await supabase
       .from('audit_logs')
       .select('*')
       .limit(1);
     
     if (error) {
       console.error('Select error:', error);
       return;
     }
     
     console.log('Select successful. Sample data:', data);
     
     if (data && data.length > 0) {
       console.log('Available columns:', Object.keys(data[0]));
     } else {
       console.log('Table is empty, but accessible');
       
       // Try a basic insert with required fields
          console.log('Trying basic insert with required fields...');
          const basicRecord = {
            id: Date.now(),
            action: 'test_action',
            resource_type: 'test_resource'
          };
       
       const { data: insertData, error: insertError } = await supabase
         .from('audit_logs')
         .insert(basicRecord)
         .select();
         
       if (insertError) {
         console.error('Basic insert error:', insertError);
       } else {
         console.log('Basic insert successful:', insertData);
         if (insertData && insertData.length > 0) {
           console.log('Columns after insert:', Object.keys(insertData[0]));
         }
         
         // Clean up
         await supabase
           .from('audit_logs')
           .delete()
           .eq('id', basicRecord.id);
       }
     }
     
  } catch (err) {
    console.error('Error testing table structure:', err);
  }
}

testTableColumns();