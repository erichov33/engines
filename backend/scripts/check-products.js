const { supabase } = require('../config/supabase');

async function checkProducts() {
  console.log('🔍 Checking products in database...');
  
  try {
    // Check all products
    const { data: products, error } = await supabase
      .from('products')
      .select('*');
    
    if (error) {
      console.error('❌ Error fetching products:', error);
      return;
    }
    
    console.log('✅ Products found:', products.length);
    
    if (products.length > 0) {
      console.log('\n📋 Product details:');
      products.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name} (${product.type})`);
        console.log(`   ID: ${product.id}`);
        console.log(`   Amount: ${product.min_amount} - ${product.max_amount}`);
        console.log(`   Active: ${product.is_active}`);
        console.log('');
      });
    } else {
      console.log('\n❌ No products found in database');
      console.log('\n🔧 Let\'s insert some sample products...');
      
      const sampleProducts = [
        {
          name: 'Personal Loan',
          type: 'personal',
          description: 'Unsecured personal loan for various purposes',
          min_amount: 10000,
          max_amount: 500000,
          min_score_required: 60,
          max_score_required: 100,
          interest_rate: 15.5,
          term_months: 24,
          eligibility_rules: JSON.stringify({"min_income": 30000, "employment_duration": 6, "max_debt_ratio": 0.4}),
          is_active: true
        },
        {
          name: 'Business Loan',
          type: 'business',
          description: 'Loan for business expansion and working capital',
          min_amount: 50000,
          max_amount: 2000000,
          min_score_required: 70,
          max_score_required: 100,
          interest_rate: 12.5,
          term_months: 36,
          eligibility_rules: JSON.stringify({"min_income": 100000, "employment_duration": 12, "max_debt_ratio": 0.5}),
          is_active: true
        },
        {
          name: 'Emergency Loan',
          type: 'emergency',
          description: 'Quick loan for emergency situations',
          min_amount: 5000,
          max_amount: 100000,
          min_score_required: 40,
          max_score_required: 100,
          interest_rate: 18.0,
          term_months: 12,
          eligibility_rules: JSON.stringify({"min_income": 20000, "employment_duration": 3, "max_debt_ratio": 0.6}),
          is_active: true
        }
      ];
      
      const { data: insertedProducts, error: insertError } = await supabase
        .from('products')
        .insert(sampleProducts)
        .select();
      
      if (insertError) {
        console.error('❌ Error inserting products:', insertError);
      } else {
        console.log('✅ Successfully inserted', insertedProducts.length, 'products');
        insertedProducts.forEach((product, index) => {
          console.log(`${index + 1}. ${product.name} (ID: ${product.id})`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run if called directly
if (require.main === module) {
  checkProducts();
}

module.exports = { checkProducts };