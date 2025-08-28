const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult, query } = require('express-validator');
const { getSupabase } = require('../config/supabase');
const { authenticateToken, optionalAuth, logUserAction } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const scoringEngine = require('../services/scoringEngine');
const workflowEngine = require('../services/workflowEngine');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 10 // Maximum 10 files
  },
  fileFilter: (req, file, cb) => {
    // Allow common document formats and CSV for transactions
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|csv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'text/csv' || file.mimetype === 'application/csv';
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new AppError('Invalid file type. Only JPEG, PNG, PDF, DOC, DOCX, CSV allowed', 400, 'INVALID_FILE_TYPE'));
    }
  }
});

// Application submission validation
const applicationValidation = [
  body('full_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('id_number')
    .trim()
    .isLength({ min: 5, max: 20 })
    .withMessage('ID number must be between 5 and 20 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('phone')
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('employment_type')
    .isIn(['employed', 'self_employed', 'business_owner', 'unemployed'])
    .withMessage('Invalid employment type'),
  body('monthly_income')
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Monthly income must be a valid positive number'),
  body('loan_amount')
    .isFloat({ min: 100, max: 1000000 })
    .withMessage('Loan amount must be between 100 and 1,000,000'),
  body('loan_purpose')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Loan purpose must not exceed 500 characters'),
  body('date_of_birth')
    .isISO8601()
    .withMessage('Please provide a valid date of birth')
];

// POST /api/applications - Submit new application (public endpoint)
router.post('/', 
  upload.array('documents', 10),
  applicationValidation,
  logUserAction('APPLICATION_SUBMIT'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(error => `${error.path}: ${error.msg}`).join(', ');
      throw new AppError(`Validation failed: ${errorMessages}`, 400, 'VALIDATION_ERROR');
    }

    const {
      full_name,
      id_number,
      email,
      phone,
      employment_type,
      monthly_income,
      loan_amount,
      loan_purpose,
      date_of_birth,
      product_type,
      employer_name,
      existing_loans
    } = req.body;

    const supabase = getSupabase();
    
    // Check if customer already has pending application
    const { data: existingApplication, error: checkError } = await supabase
      .from('applications')
      .select('id')
      .eq('customer_id', id_number)
      .in('status', ['pending_verification', 'verified', 'under_review'])
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw new AppError('Database error', 500, 'DATABASE_ERROR');
    }

    if (existingApplication) {
      throw new AppError('Customer already has a pending application', 409, 'PENDING_APPLICATION_EXISTS');
    }

    // Generate unique reference number
    const referenceNumber = 'ZIN' + Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4).toUpperCase();

    // Process uploaded documents
    const documents = req.files ? req.files.map(file => ({
      originalName: file.originalname,
      filename: file.filename,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      uploadedAt: new Date().toISOString(),
      type: determineDocumentType(file.originalname)
    })) : [];

    // Create application
    const { data: result, error: insertError } = await supabase
      .from('applications')
      .insert({
        reference_number: referenceNumber,
        customer_name: full_name,
        customer_id: id_number,
        customer_email: email,
        customer_phone: phone,
        employment_status: employment_type,
        monthly_income: monthly_income,
        requested_amount: loan_amount,
        loan_purpose: loan_purpose,
        documents: JSON.stringify(documents),
        status: 'pending_verification'
      })
      .select('*')
      .single();

    if (insertError) {
      throw new AppError('Failed to create application', 500, 'DATABASE_ERROR');
    }

    // Process workflow rules for new application
    try {
      await workflowEngine.processApplication(result);
    } catch (workflowError) {
      console.error('Workflow processing error:', workflowError);
      // Don't fail the application creation if workflow fails
    }

    res.status(201).json({
      message: 'Application submitted successfully',
      applicationId: result.id,
      referenceNumber: referenceNumber,
      status: 'pending_verification',
      documentsUploaded: documents.length,
      nextSteps: [
        'Your application is now under review',
        'Our team will verify your documents within 24-48 hours',
        'You will receive updates via email and SMS'
      ]
    });
  })
);

// GET /api/applications/status/:referenceNumber - Check application status (public)
router.get('/status/:referenceNumber', 
  asyncHandler(async (req, res) => {
    const { referenceNumber } = req.params;
    const supabase = getSupabase();

    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('id, reference_number, customer_name, status, verification_status, created_at, updated_at, verification_notes')
      .eq('reference_number', referenceNumber)
      .single();

    if (appError && appError.code !== 'PGRST116') {
      throw new AppError('Database error', 500, 'DATABASE_ERROR');
    }

    if (!application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    // Get decision if available
    const { data: decision, error: decisionError } = await supabase
      .from('decisions')
      .select('automated_decision, final_decision, approved_amount')
      .eq('application_id', application.id)
      .single();

    if (decisionError && decisionError.code !== 'PGRST116') {
      throw new AppError('Database error', 500, 'DATABASE_ERROR');
    }

    const statusInfo = {
      referenceNumber: application.reference_number,
      customerName: application.customer_name,
      status: application.status,
      verificationStatus: application.verification_status,
      submittedAt: application.created_at,
      lastUpdated: application.updated_at,
      decision: decision ? {
        automated: decision.automated_decision,
        final: decision.final_decision,
        approvedAmount: decision.approved_amount
      } : null
    };

    res.json(statusInfo);
  })
);

// GET /api/applications - Get applications for staff (with filters)
router.get('/', 
  [
    query('status').optional().isIn(['pending_verification', 'verified', 'under_review', 'approved', 'rejected']),
    query('verification_status').optional().isIn(['pending', 'passed', 'failed']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Invalid query parameters', 400, 'INVALID_QUERY');
    }

    const {
      status,
      verification_status,
      page = 1,
      limit = 20,
      search
    } = req.query;

    const supabase = getSupabase();
    const offset = (page - 1) * limit;

    // Build query with filters
    let query = supabase
      .from('applications')
      .select(`
        *,
        verified_by_user:users!verified_by(name),
        decisions(automated_score, automated_decision, final_decision)
      `);

    if (status) {
      query = query.eq('status', status);
    }

    if (verification_status) {
      query = query.eq('verification_status', verification_status);
    }

    if (search) {
      query = query.or(`customer_name.ilike.%${search}%,customer_id.ilike.%${search}%,reference_number.ilike.%${search}%`);
    }

    // Get applications with pagination
    const { data: applications, error: appsError, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)
      .limit(limit);

    if (appsError) {
      throw new AppError('Failed to fetch applications', 500, 'DATABASE_ERROR');
    }

    // Get total count for pagination
    let countQuery = supabase
      .from('applications')
      .select('*', { count: 'exact', head: true });

    if (status) {
      countQuery = countQuery.eq('status', status);
    }

    if (verification_status) {
      countQuery = countQuery.eq('verification_status', verification_status);
    }

    if (search) {
      countQuery = countQuery.or(`customer_name.ilike.%${search}%,customer_id.ilike.%${search}%,reference_number.ilike.%${search}%`);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      throw new AppError('Failed to get applications count', 500, 'DATABASE_ERROR');
    }

    res.json({
      applications: applications.map(app => ({
        ...app,
        documents: app.documents ? JSON.parse(app.documents) : [],
        verified_by_name: app.verified_by_user?.name || null,
        automated_score: app.decisions?.[0]?.automated_score || null,
        automated_decision: app.decisions?.[0]?.automated_decision || null,
        final_decision: app.decisions?.[0]?.final_decision || null
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });
  })
);

// GET /api/applications/:id - Get specific application details
router.get('/:id', 
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const supabase = getSupabase();

    // Get application with verified_by user details
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select(`
        *,
        verified_by_user:users!verified_by(name)
      `)
      .eq('id', id)
      .single();

    if (appError || !application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    // Get decision details with processed_by user details
    const { data: decision, error: decisionError } = await supabase
      .from('decisions')
      .select(`
        *,
        processed_by_user:users!processed_by(name)
      `)
      .eq('application_id', id)
      .single();

    if (decisionError && decisionError.code !== 'PGRST116') {
      throw new AppError('Error fetching decision details', 500, 'DATABASE_ERROR');
    }

    // Parse JSON fields and map Supabase structure
    const mappedApplication = {
      ...application,
      documents: application.documents ? JSON.parse(application.documents) : [],
      verified_by_name: application.verified_by_user?.name || null
    };

    let mappedDecision = null;
    if (decision) {
      mappedDecision = {
        ...decision,
        rules_triggered: decision.rules_triggered ? JSON.parse(decision.rules_triggered) : [],
        recommended_products: decision.recommended_products ? JSON.parse(decision.recommended_products) : [],
        processed_by_name: decision.processed_by_user?.name || null
      };
    }

    res.json({
      application: mappedApplication,
      decision: mappedDecision
    });
  })
);

// PUT /api/applications/:id/verify - Verify application documents
router.put('/:id/verify', 
  [
    body('verification_status').isIn(['passed', 'failed']).withMessage('Status must be passed or failed'),
    body('verification_notes').optional().trim().isLength({ max: 1000 }).withMessage('Notes too long')
  ],
  logUserAction('VERIFY_APPLICATION'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    const { id } = req.params;
    const { verification_status, verification_notes } = req.body;
    const supabase = getSupabase();

    // Check if application exists and is in correct status
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (appError || !application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    if (application.status !== 'pending_verification') {
      throw new AppError('Application is not pending verification', 400, 'INVALID_STATUS');
    }

    // Update verification status
    const newStatus = verification_status === 'passed' ? 'verified' : 'rejected';
    const { data: updatedApplication, error: updateError } = await supabase
      .from('applications')
      .update({
        verification_status,
        verification_notes,
        verified_by: null,
        verified_at: new Date().toISOString(),
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      throw new AppError('Failed to update application', 500, 'DATABASE_ERROR');
    }

    // Process workflow rules after verification status change
    try {
      await workflowEngine.processApplication(updatedApplication);
    } catch (workflowError) {
      console.error('Workflow processing error:', workflowError);
      // Don't fail the verification if workflow fails
    }

    // If verification passed, trigger automated scoring
    if (verification_status === 'passed') {
      try {
        const scoringResult = await scoringEngine.calculateScore(application);
        
        // Get available products
        const { data: products, error: productsError } = await supabase
          .from('products')
          .select('*')
          .eq('is_active', true);

        if (productsError) {
          throw new AppError('Failed to fetch products', 500, 'DATABASE_ERROR');
        }

        const recommendations = await scoringEngine.getProductRecommendations(scoringResult, products);
        await scoringEngine.saveDecision(scoringResult, recommendations);

        // Update application status based on automated decision
        const finalStatus = scoringResult.decision === 'APPROVED' ? 'approved' : 
                           scoringResult.decision === 'REJECTED' ? 'rejected' : 'under_review';
        
        const { error: statusUpdateError } = await supabase
          .from('applications')
          .update({
            status: finalStatus,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);

        if (statusUpdateError) {
          throw new AppError('Failed to update application status', 500, 'DATABASE_ERROR');
        }

        res.json({
          message: 'Application verified and processed successfully',
          verification_status,
          automated_decision: scoringResult.decision,
          score: scoringResult.scorePercentage,
          recommendations: recommendations.filter(r => r.eligible !== false)
        });
      } catch (scoringError) {
        console.error('Scoring error:', scoringError);
        res.json({
          message: 'Application verified but scoring failed',
          verification_status,
          error: 'Automated scoring will be retried'
        });
      }
    } else {
      res.json({
        message: 'Application verification completed',
        verification_status
      });
    }
  })
);

// Upload transactions for an application
router.post('/:id/transactions', 
  upload.single('transactions'),
  asyncHandler(async (req, res) => {
    const { id: applicationId } = req.params;
    const supabase = getSupabase();

    // Check if application exists
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('id')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Transaction file is required' });
    }

    try {
      // Read and parse CSV file
      const fs = require('fs');
      const csvContent = fs.readFileSync(req.file.path, 'utf8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ error: 'CSV file must contain header and at least one transaction' });
      }

      // Parse transactions (skip header)
      const transactions = [];
      for (let i = 1; i < lines.length; i++) {
        const [date, amount, description, category] = lines[i].split(',').map(field => field.replace(/"/g, '').trim());
        
        if (date && amount && description && category) {
          const amountValue = parseFloat(amount);
          transactions.push({
            application_id: applicationId,
            transaction_date: date,
            amount: Math.abs(amountValue),
            transaction_type: amountValue >= 0 ? 'CREDIT' : 'DEBIT',
            description: description,
            category: category,
            created_at: new Date().toISOString()
          });
        }
      }

      if (transactions.length === 0) {
        return res.status(400).json({ error: 'No valid transactions found in CSV file' });
      }

      // Insert transactions into database
      const { data: insertedTransactions, error: insertError } = await supabase
        .from('financial_transactions')
        .insert(transactions)
        .select();

      if (insertError) {
        console.error('Error inserting transactions:', insertError);
        throw new AppError('Failed to save transactions', 500, 'DATABASE_ERROR');
      }

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      res.json({
        message: 'Transactions uploaded successfully',
        count: insertedTransactions.length,
        transactions: insertedTransactions
      });

    } catch (error) {
      // Clean up uploaded file on error
      if (req.file && req.file.path) {
        try {
          const fs = require('fs');
          fs.unlinkSync(req.file.path);
        } catch (cleanupError) {
          console.error('Error cleaning up file:', cleanupError);
        }
      }
      throw error;
    }
  })
);

// Helper function to determine document type
function determineDocumentType(filename) {
  const name = filename.toLowerCase();
  if (name.includes('id') || name.includes('passport') || name.includes('license')) {
    return 'id_document';
  }
  if (name.includes('payslip') || name.includes('salary') || name.includes('income')) {
    return 'proof_of_income';
  }
  if (name.includes('bank') || name.includes('statement')) {
    return 'bank_statement';
  }
  if (name.includes('employment') || name.includes('contract')) {
    return 'employment_verification';
  }
  return 'other';
}

module.exports = router;