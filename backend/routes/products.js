const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { getSupabase } = require('../config/supabase');
const { authenticateToken, optionalAuth, logUserAction } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const scoringEngine = require('../services/scoringEngine');

const router = express.Router();

// GET /api/products - Get all active products
router.get('/', 
  optionalAuth,
  [
    query('active').optional().isBoolean().withMessage('Active must be boolean'),
    query('type').optional().isIn(['personal', 'business', 'emergency', 'airtime', 'cash', 'device', 'bnpl']).withMessage('Invalid product type')
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Invalid query parameters', 400, 'INVALID_QUERY');
    }

    const { active = true, type } = req.query;
    const supabase = getSupabase();

    let query = supabase
      .from('products')
      .select(`
        id, name, type, description, min_amount, max_amount,
        min_score_required, max_score_required, interest_rate,
        term_months, eligibility_rules, is_active, created_at
      `)
      .order('name', { ascending: true });

    if (active !== undefined) {
      const activeValue = active === true || active === 'true';
      query = query.eq('is_active', activeValue);
    }

    if (type) {
      query = query.eq('type', type);
    }

    const { data: products, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      throw new AppError(`Failed to fetch products: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    // Parse eligibility rules JSON
    const formattedProducts = products.map(product => ({
      ...product,
      eligibility_rules: product.eligibility_rules ? JSON.parse(product.eligibility_rules) : [],
      is_active: Boolean(product.is_active)
    }));

    res.json({
      products: formattedProducts,
      total: formattedProducts.length
    });
  })
);

// GET /api/products/:id - Get specific product details
router.get('/:id', 
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const supabase = getSupabase();

    const { data: product, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !product) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    // Parse eligibility rules and format response
    const formattedProduct = {
      ...product,
      eligibility_rules: product.eligibility_rules ? JSON.parse(product.eligibility_rules) : [],
      is_active: Boolean(product.is_active)
    };

    res.json({ product: formattedProduct });
  })
);

// GET /api/products/recommendations/:applicationId - Get product recommendations for application
router.get('/recommendations/:applicationId', 
  asyncHandler(async (req, res) => {
    const { applicationId } = req.params;
    const supabase = getSupabase();

    // Get application details
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    // Get existing decision or calculate new score
    const { data: scoringResult, error: decisionError } = await supabase
      .from('decisions')
      .select('*')
      .eq('application_id', applicationId)
      .single();

    let finalScoringResult = scoringResult;

    if (decisionError && decisionError.code === 'PGRST116') {
      // Calculate score if not exists
      const newScoringResult = await scoringEngine.calculateScore(application);
      
      // Save the decision
      const decisionId = await scoringEngine.saveDecision(newScoringResult, []);
      
      scoringResult = {
        automated_score: newScoringResult.scorePercentage,
        automated_decision: newScoringResult.decision,
        rules_triggered: JSON.stringify(newScoringResult.ruleResults)
      };
    } else {
      // Parse existing rules
      if (scoringResult.rules_triggered) {
        scoringResult.rules_triggered = JSON.parse(scoringResult.rules_triggered);
      }
    }

    // Get all active products
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true);

    if (productsError) {
      throw new AppError('Failed to fetch products', 500, 'DATABASE_ERROR');
    }

    // Generate recommendations
    const mockScoringResult = {
      scorePercentage: scoringResult.automated_score,
      decision: scoringResult.automated_decision
    };

    const recommendations = await scoringEngine.getProductRecommendations(mockScoringResult, products);

    res.json({
      applicationId: parseInt(applicationId),
      score: scoringResult.automated_score,
      decision: scoringResult.automated_decision,
      recommendations,
      eligibleProducts: recommendations.filter(r => r.eligible !== false),
      ineligibleProducts: recommendations.filter(r => r.eligible === false)
    });
  })
);

// POST /api/products - Create new product
router.post('/', 
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('type').isIn(['personal', 'business', 'emergency', 'airtime', 'cash', 'device', 'bnpl']).withMessage('Invalid product type'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description too long'),
    body('min_amount').isFloat({ min: 0 }).withMessage('Min amount must be positive'),
    body('max_amount').isFloat({ min: 0 }).withMessage('Max amount must be positive'),
    body('min_score_required').isFloat({ min: 0, max: 100 }).withMessage('Min score must be 0-100'),
    body('max_score_required').isFloat({ min: 0, max: 100 }).withMessage('Max score must be 0-100'),
    body('interest_rate').isFloat({ min: 0, max: 100 }).withMessage('Interest rate must be 0-100'),
    body('term_months').isInt({ min: 1, max: 120 }).withMessage('Term must be 1-120 months'),
    body('eligibility_rules').optional().isArray().withMessage('Eligibility rules must be array')
  ],
  logUserAction('CREATE_PRODUCT'),
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
      throw new AppError('Only administrators can create products', 403, 'INSUFFICIENT_PERMISSIONS');
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    const {
      name,
      type,
      description,
      min_amount,
      max_amount,
      min_score_required,
      max_score_required,
      interest_rate,
      term_months,
      eligibility_rules = []
    } = req.body;

    // Validate amount range
    if (min_amount >= max_amount) {
      throw new AppError('Min amount must be less than max amount', 400, 'INVALID_AMOUNT_RANGE');
    }

    // Validate score range
    if (min_score_required > max_score_required) {
      throw new AppError('Min score must be less than or equal to max score', 400, 'INVALID_SCORE_RANGE');
    }

    const supabase = getSupabase();

    // Check if product name already exists
    const { data: existingProduct, error: checkError } = await supabase
      .from('products')
      .select('id')
      .eq('name', name)
      .single();

    if (existingProduct && !checkError) {
      throw new AppError('Product with this name already exists', 409, 'PRODUCT_EXISTS');
    }

    // Create product
    const { data: newProduct, error: createError } = await supabase
      .from('products')
      .insert({
        name,
        type,
        description,
        min_amount,
        max_amount,
        min_score_required,
        max_score_required,
        interest_rate,
        term_months,
        eligibility_rules: JSON.stringify(eligibility_rules)
      })
      .select()
      .single();

    if (createError) {
      throw new AppError('Failed to create product', 500, 'CREATE_FAILED');
    }

    // Parse eligibility rules
    if (newProduct.eligibility_rules) {
      newProduct.eligibility_rules = JSON.parse(newProduct.eligibility_rules);
    }
    newProduct.is_active = Boolean(newProduct.is_active);

    res.status(201).json({
      message: 'Product created successfully',
      product: newProduct
    });
  })
);

// PUT /api/products/:id - Update product
router.put('/:id', 
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description too long'),
    body('min_amount').optional().isFloat({ min: 0 }).withMessage('Min amount must be positive'),
    body('max_amount').optional().isFloat({ min: 0 }).withMessage('Max amount must be positive'),
    body('min_score_required').optional().isFloat({ min: 0, max: 100 }).withMessage('Min score must be 0-100'),
    body('max_score_required').optional().isFloat({ min: 0, max: 100 }).withMessage('Max score must be 0-100'),
    body('interest_rate').optional().isFloat({ min: 0, max: 100 }).withMessage('Interest rate must be 0-100'),
    body('term_months').optional().isInt({ min: 1, max: 120 }).withMessage('Term must be 1-120 months'),
    body('eligibility_rules').optional().isArray().withMessage('Eligibility rules must be array'),
    body('is_active').optional().isBoolean().withMessage('Is active must be boolean')
  ],
  logUserAction('UPDATE_PRODUCT'),
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
      throw new AppError('Only administrators can update products', 403, 'INSUFFICIENT_PERMISSIONS');
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    const { id } = req.params;
    const supabase = getSupabase();

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !existingProduct) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    // Build update query
    const updates = [];
    const params = [];
    const allowedFields = [
      'name', 'description', 'min_amount', 'max_amount', 'min_score_required',
      'max_score_required', 'interest_rate', 'term_months', 'is_active'
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    if (req.body.eligibility_rules !== undefined) {
      updates.push('eligibility_rules = ?');
      params.push(JSON.stringify(req.body.eligibility_rules));
    }

    if (updates.length === 0) {
      throw new AppError('No valid fields to update', 400, 'NO_UPDATES');
    }

    // Validate ranges if both min and max are being updated
    const newMinAmount = req.body.min_amount !== undefined ? req.body.min_amount : existingProduct.min_amount;
    const newMaxAmount = req.body.max_amount !== undefined ? req.body.max_amount : existingProduct.max_amount;
    const newMinScore = req.body.min_score_required !== undefined ? req.body.min_score_required : existingProduct.min_score_required;
    const newMaxScore = req.body.max_score_required !== undefined ? req.body.max_score_required : existingProduct.max_score_required;

    if (newMinAmount >= newMaxAmount) {
      throw new AppError('Min amount must be less than max amount', 400, 'INVALID_AMOUNT_RANGE');
    }

    if (newMinScore > newMaxScore) {
      throw new AppError('Min score must be less than or equal to max score', 400, 'INVALID_SCORE_RANGE');
    }

    // Build update object for Supabase
    const updateData = {};
    for (let i = 0; i < updates.length; i++) {
      const field = updates[i].split(' = ')[0];
      updateData[field] = params[i];
    }
    updateData.updated_at = new Date().toISOString();

    // Update product
    const { error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id);

    if (updateError) {
      throw new AppError('Failed to update product', 500, 'UPDATE_FAILED');
    }

    // Get updated product
    const { data: updatedProduct, error: fetchUpdatedError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchUpdatedError || !updatedProduct) {
      throw new AppError('Failed to fetch updated product', 500, 'FETCH_FAILED');
    }

    // Parse eligibility rules
    if (updatedProduct.eligibility_rules) {
      updatedProduct.eligibility_rules = JSON.parse(updatedProduct.eligibility_rules);
    }
    updatedProduct.is_active = Boolean(updatedProduct.is_active);

    res.json({
      message: 'Product updated successfully',
      product: updatedProduct
    });
  })
);

// DELETE /api/products/:id - Deactivate product
router.delete('/:id',
  logUserAction('DELETE_PRODUCT'),
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
      throw new AppError('Only administrators can delete products', 403, 'INSUFFICIENT_PERMISSIONS');
    }

    const { id } = req.params;
    const supabase = getSupabase();

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !existingProduct) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    // Check if product is referenced in any decisions
    const { data: decisions, error: decisionsError } = await supabase
      .from('decisions')
      .select('recommended_products')
      .like('recommended_products', `%"productId":${id}%`);

    if (decisionsError) {
      throw new AppError('Failed to check product references', 500, 'CHECK_REFERENCES_FAILED');
    }

    const referencedInDecisions = decisions && decisions.length > 0;

    if (referencedInDecisions) {
      // Soft delete by deactivating instead of hard delete
      const { error: updateError } = await supabase
        .from('products')
        .update({ 
          is_active: false, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (updateError) {
        throw new AppError('Failed to deactivate product', 500, 'DEACTIVATE_FAILED');
      }

      res.json({
        message: 'Product deactivated (referenced in existing decisions)',
        action: 'deactivated'
      });
    } else {
      // Hard delete if not referenced
      const { error: deleteError } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (deleteError) {
        throw new AppError('Failed to delete product', 500, 'DELETE_FAILED');
      }

      res.json({
        message: 'Product deleted successfully',
        action: 'deleted'
      });
    }
  })
);

// GET /api/products/stats/summary - Get product statistics
router.get('/stats/summary', 
  asyncHandler(async (req, res) => {
    const supabase = getSupabase();

    // Get product counts by type
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('type, is_active');

    if (productsError) {
      throw new AppError('Failed to fetch product statistics', 500, 'STATS_FETCH_FAILED');
    }

    // Process product stats
    const productStats = products.reduce((acc, product) => {
      const type = product.type;
      if (!acc[type]) {
        acc[type] = { type, count: 0, active_count: 0 };
      }
      acc[type].count++;
      if (product.is_active) {
        acc[type].active_count++;
      }
      return acc;
    }, {});

    const productStatsArray = Object.values(productStats);

    // Get recommendation statistics
    const { data: decisions, error: decisionsError } = await supabase
      .from('decisions')
      .select('automated_decision, automated_score');

    if (decisionsError) {
      throw new AppError('Failed to fetch recommendation statistics', 500, 'STATS_FETCH_FAILED');
    }

    const recommendationStats = {
      total_decisions: decisions.length,
      approved_count: decisions.filter(d => d.automated_decision === 'APPROVED').length,
      rejected_count: decisions.filter(d => d.automated_decision === 'REJECTED').length,
      avg_score: decisions.length > 0 
        ? decisions.reduce((sum, d) => sum + (d.automated_score || 0), 0) / decisions.length 
        : 0
    };

    res.json({
      productStats: productStatsArray,
      recommendationStats: {
        ...recommendationStats,
        avg_score: recommendationStats.avg_score ? Math.round(recommendationStats.avg_score * 100) / 100 : 0
      }
    });
  })
);

module.exports = router;