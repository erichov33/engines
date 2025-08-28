const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const identityVerificationService = require('../services/identityVerificationService');
const amlPepService = require('../services/amlPepService');
const fraudDetectionService = require('../services/fraudDetectionService');
const realTimeVerificationService = require('../services/realTimeVerificationService');
const biometricVerificationService = require('../services/biometricVerificationService');
const governmentDbService = require('../services/governmentDbService');

const router = express.Router();

/**
 * Validation middleware
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * Start comprehensive real-time verification
 * POST /api/verification/start
 */
router.post('/start',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('requestData').isObject().withMessage('Request data is required'),
    body('applicationData').isObject().withMessage('Application data is required'),
    body('options').optional().isObject()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, requestData, applicationData, options = {} } = req.body;
      
      // Add user context to request data
      const enrichedRequestData = {
        ...requestData,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        acceptLanguage: req.get('Accept-Language'),
        acceptEncoding: req.get('Accept-Encoding'),
        timestamp: new Date().toISOString(),
        userId: req.user?.id
      };

      const result = await realTimeVerificationService.startVerification(
        applicationId,
        enrichedRequestData,
        applicationData,
        options
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get verification status
 * GET /api/verification/status/:sessionId
 */
router.get('/status/:sessionId',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      const status = await realTimeVerificationService.getVerificationStatus(sessionId);
      
      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get application verification results
 * GET /api/verification/application/:applicationId
 */
router.get('/application/:applicationId',
  authenticateToken,
  [
    param('applicationId').isUUID().withMessage('Valid application ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId } = req.params;
      const results = await realTimeVerificationService.getApplicationVerificationResults(applicationId);
      
      res.json({
        success: true,
        data: results
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Retry failed verification
 * POST /api/verification/retry/:sessionId
 */
router.post('/retry/:sessionId',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required'),
    body('steps').optional().isArray().withMessage('Steps must be an array')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      const { steps } = req.body;
      
      const result = await realTimeVerificationService.retryVerification(sessionId, steps);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Identity Verification Routes
 */

/**
 * Initiate identity verification
 * POST /api/verification/identity/initiate
 */
router.post('/identity/initiate',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('customerData').isObject().withMessage('Customer data is required'),
    body('customerData.firstName').notEmpty().withMessage('First name is required'),
    body('customerData.lastName').notEmpty().withMessage('Last name is required'),
    body('customerData.dateOfBirth').isISO8601().withMessage('Valid date of birth is required'),
    body('customerData.country').isLength({ min: 2, max: 2 }).withMessage('Valid country code is required'),
    body('provider').optional().isIn(['jumio', 'onfido', 'veriff']).withMessage('Invalid provider')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, customerData, provider } = req.body;
      
      const result = await identityVerificationService.initiateVerification(
        applicationId,
        customerData,
        { provider }
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get identity verification status
 * GET /api/verification/identity/:verificationId
 */
router.get('/identity/:verificationId',
  authenticateToken,
  [
    param('verificationId').isUUID().withMessage('Valid verification ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { verificationId } = req.params;
      const result = await identityVerificationService.getVerificationStatus(verificationId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Identity verification webhook
 * POST /api/verification/identity/webhook/:provider
 */
router.post('/identity/webhook/:provider',
  [
    param('provider').isIn(['jumio', 'onfido', 'veriff']).withMessage('Invalid provider')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { provider } = req.params;
      const webhookData = req.body;
      
      await identityVerificationService.handleWebhook(provider, webhookData);
      
      res.json({
        success: true,
        message: 'Webhook processed successfully'
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * AML/PEP Screening Routes
 */

/**
 * Perform AML/PEP screening
 * POST /api/verification/aml-pep/screen
 */
router.post('/aml-pep/screen',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('customerData').isObject().withMessage('Customer data is required'),
    body('customerData.name').notEmpty().withMessage('Customer name is required'),
    body('customerData.country').optional().isLength({ min: 2, max: 2 }),
    body('customerData.dateOfBirth').optional().isISO8601(),
    body('options').optional().isObject()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, customerData, options = {} } = req.body;
      
      const result = await amlPepService.performScreening(
        applicationId,
        customerData,
        options
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get AML/PEP screening results
 * GET /api/verification/aml-pep/:screeningId
 */
router.get('/aml-pep/:screeningId',
  authenticateToken,
  [
    param('screeningId').isUUID().withMessage('Valid screening ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { screeningId } = req.params;
      const result = await amlPepService.getScreeningResults(screeningId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Perform ongoing monitoring
 * POST /api/verification/aml-pep/monitor/:customerId
 */
router.post('/aml-pep/monitor/:customerId',
  authenticateToken,
  [
    param('customerId').isUUID().withMessage('Valid customer ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { customerId } = req.params;
      const result = await amlPepService.performOngoingMonitoring(customerId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Fraud Detection Routes
 */

/**
 * Analyze fraud
 * POST /api/verification/fraud/analyze
 */
router.post('/fraud/analyze',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('requestData').isObject().withMessage('Request data is required'),
    body('applicationData').isObject().withMessage('Application data is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, requestData, applicationData } = req.body;
      
      // Enrich request data
      const enrichedRequestData = {
        ...requestData,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        acceptLanguage: req.get('Accept-Language'),
        acceptEncoding: req.get('Accept-Encoding'),
        timestamp: new Date().toISOString()
      };
      
      const result = await fraudDetectionService.analyzeFraud(
        applicationId,
        enrichedRequestData,
        applicationData
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get fraud analysis results
 * GET /api/verification/fraud/:analysisId
 */
router.get('/fraud/:analysisId',
  authenticateToken,
  [
    param('analysisId').isUUID().withMessage('Valid analysis ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { analysisId } = req.params;
      const result = await fraudDetectionService.getFraudAnalysis(analysisId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Verification Dashboard Routes
 */

/**
 * Get verification statistics
 * GET /api/verification/stats
 */
router.get('/stats',
  authenticateToken,
  [
    query('startDate').optional().isISO8601().withMessage('Valid start date required'),
    query('endDate').optional().isISO8601().withMessage('Valid end date required'),
    query('period').optional().isIn(['day', 'week', 'month']).withMessage('Invalid period')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { startDate, endDate, period = 'week' } = req.query;
      
      // Calculate date range
      const end = endDate ? new Date(endDate) : new Date();
      const start = startDate ? new Date(startDate) : new Date(end.getTime() - (period === 'day' ? 24 * 60 * 60 * 1000 : period === 'week' ? 7 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000));
      
      const { getSupabase } = require('../config/supabase');
      const supabase = getSupabase();
      
      // Get verification session statistics
      const { data: sessions } = await supabase
        .from('verification_sessions')
        .select('status, overall_risk_level, created_at')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString());
      
      // Get fraud analysis statistics
      const { data: fraudAnalyses } = await supabase
        .from('fraud_analyses')
        .select('risk_level, fraud_score, created_at')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString());
      
      // Get AML/PEP screening statistics
      const { data: amlScreenings } = await supabase
        .from('aml_pep_screenings')
        .select('risk_level, risk_score, created_at')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString());
      
      const stats = {
        period: { start: start.toISOString(), end: end.toISOString() },
        verificationSessions: {
          total: sessions?.length || 0,
          completed: sessions?.filter(s => s.status === 'completed').length || 0,
          failed: sessions?.filter(s => s.status === 'failed').length || 0,
          riskDistribution: {
            low: sessions?.filter(s => s.overall_risk_level === 'low').length || 0,
            medium: sessions?.filter(s => s.overall_risk_level === 'medium').length || 0,
            high: sessions?.filter(s => s.overall_risk_level === 'high').length || 0
          }
        },
        fraudAnalyses: {
          total: fraudAnalyses?.length || 0,
          averageScore: fraudAnalyses?.length ? Math.round(fraudAnalyses.reduce((sum, f) => sum + (f.fraud_score || 0), 0) / fraudAnalyses.length) : 0,
          riskDistribution: {
            low: fraudAnalyses?.filter(f => f.risk_level === 'low').length || 0,
            medium: fraudAnalyses?.filter(f => f.risk_level === 'medium').length || 0,
            high: fraudAnalyses?.filter(f => f.risk_level === 'high').length || 0
          }
        },
        amlPepScreenings: {
          total: amlScreenings?.length || 0,
          averageScore: amlScreenings?.length ? Math.round(amlScreenings.reduce((sum, a) => sum + (a.risk_score || 0), 0) / amlScreenings.length) : 0,
          riskDistribution: {
            low: amlScreenings?.filter(a => a.risk_level === 'low').length || 0,
            medium: amlScreenings?.filter(a => a.risk_level === 'medium').length || 0,
            high: amlScreenings?.filter(a => a.risk_level === 'high').length || 0
          }
        }
      };
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get recent verification activities
 * GET /api/verification/activities
 */
router.get('/activities',
  authenticateToken,
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { limit = 20, offset = 0 } = req.query;
      
      const { getSupabase } = require('../config/supabase');
      const supabase = getSupabase();
      
      const { data: activities, error } = await supabase
        .from('verification_sessions')
        .select(`
          id,
          application_id,
          status,
          overall_risk_level,
          overall_risk_score,
          verification_type,
          created_at,
          completed_at,
          applications!inner(
            id,
            first_name,
            last_name,
            email
          )
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      
      if (error) throw error;
      
      res.json({
        success: true,
        data: activities || []
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Initiate biometric verification
 * POST /api/verification/biometric/initiate
 */
router.post('/biometric/initiate',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('customerData').isObject().withMessage('Customer data is required'),
    body('customerData.firstName').notEmpty().withMessage('First name is required'),
    body('customerData.lastName').notEmpty().withMessage('Last name is required'),
    body('provider').optional().isIn(['facetec', 'aws_rekognition', 'microsoft_face']).withMessage('Invalid provider'),
    body('verificationTypes').optional().isArray().withMessage('Verification types must be an array')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, customerData, provider, verificationTypes, deviceInfo } = req.body;
      
      const result = await biometricVerificationService.initiateBiometricVerification(
        applicationId,
        customerData,
        { provider, verificationTypes, deviceInfo }
      );
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Process liveness detection
 * POST /api/verification/biometric/:sessionId/liveness
 */
router.post('/biometric/:sessionId/liveness',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required'),
    body('livenessData').isObject().withMessage('Liveness data is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      const { livenessData } = req.body;
      
      const result = await biometricVerificationService.processLivenessDetection(sessionId, livenessData);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Process face matching
 * POST /api/verification/biometric/:sessionId/face-match
 */
router.post('/biometric/:sessionId/face-match',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required'),
    body('faceImages').isArray().withMessage('Face images array is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      const { faceImages } = req.body;
      
      const result = await biometricVerificationService.processFaceMatching(sessionId, faceImages);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get biometric verification status
 * GET /api/verification/biometric/:sessionId
 */
router.get('/biometric/:sessionId',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      
      const result = await biometricVerificationService.getVerificationStatus(sessionId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Complete biometric verification
 * POST /api/verification/biometric/:sessionId/complete
 */
router.post('/biometric/:sessionId/complete',
  authenticateToken,
  [
    param('sessionId').isUUID().withMessage('Valid session ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { sessionId } = req.params;
      
      const result = await biometricVerificationService.completeVerification(sessionId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Initiate government database verification
 * POST /api/verification/government/initiate
 */
router.post('/government/initiate',
  authenticateToken,
  [
    body('applicationId').isUUID().withMessage('Valid application ID is required'),
    body('customerData').isObject().withMessage('Customer data is required'),
    body('customerData.country').isLength({ min: 2, max: 2 }).withMessage('Valid country code is required'),
    body('documentData').isObject().withMessage('Document data is required'),
    body('documentData.type').isIn(['passport', 'national_id', 'driving_license']).withMessage('Invalid document type'),
    body('documentData.number').notEmpty().withMessage('Document number is required'),
    body('verificationTypes').optional().isArray().withMessage('Verification types must be an array')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { applicationId, customerData, documentData, verificationTypes, priority } = req.body;
      
      const result = await governmentDbService.initiateVerification(
        applicationId,
        customerData,
        documentData,
        { verificationTypes, priority }
      );
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Get government verification status
 * GET /api/verification/government/:verificationId
 */
router.get('/government/:verificationId',
  authenticateToken,
  [
    param('verificationId').isUUID().withMessage('Valid verification ID is required')
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { verificationId } = req.params;
      
      const result = await governmentDbService.getVerificationStatus(verificationId);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;