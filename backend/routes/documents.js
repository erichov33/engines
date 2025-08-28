const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { getSupabase } = require('../config/supabase');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const ocrService = require('../services/ocrService');

const router = express.Router();

// Configure multer for document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'doc-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1 // Single file upload for processing
  },
  fileFilter: (req, file, cb) => {
    // Allow images and PDFs for OCR processing
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'application/pdf';
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new AppError('Only image files (JPEG, PNG) and PDF files are allowed', 400, 'INVALID_FILE_TYPE'));
    }
  }
});

// Validation middleware for document processing
const documentProcessingValidation = [
  body('documentType')
    .isIn(['id', 'payslip', 'bank_statement', 'employment_letter'])
    .withMessage('Invalid document type'),
  body('expectedData')
    .optional()
    .isObject()
    .withMessage('Expected data must be an object')
];

// POST /api/documents/process - Process single document with OCR
router.post('/process',
  upload.single('document'),
  documentProcessingValidation,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(error => `${error.path}: ${error.msg}`).join(', ');
      throw new AppError(`Validation failed: ${errorMessages}`, 400, 'VALIDATION_ERROR');
    }

    if (!req.file) {
      throw new AppError('No document file provided', 400, 'NO_FILE');
    }

    const { documentType, expectedData } = req.body;
    const filePath = req.file.path;

    try {
      // Parse expected data if provided as string
      let parsedExpectedData = {};
      if (expectedData) {
        parsedExpectedData = typeof expectedData === 'string' 
          ? JSON.parse(expectedData) 
          : expectedData;
      }

      // Process document with OCR
      const processingResult = await ocrService.processDocument(
        filePath, 
        documentType, 
        parsedExpectedData
      );

      // Store processing result in database
      const supabase = getSupabase();
      const { data: documentRecord, error: dbError } = await supabase
        .from('document_processing_results')
        .insert({
          id: uuidv4(),
          original_filename: req.file.originalname,
          stored_filename: req.file.filename,
          file_path: filePath,
          document_type: documentType,
          processing_result: JSON.stringify(processingResult),
          is_valid: processingResult.isValid,
          confidence_score: processingResult.confidence,
          extracted_data: JSON.stringify(processingResult.extractedData),
          validation_errors: JSON.stringify(processingResult.errors),
          processed_at: new Date().toISOString()
        })
        .select()
        .single();

      if (dbError) {
        console.error('Failed to store processing result:', dbError);
        // Continue without failing the request
      }

      res.json({
        success: true,
        documentId: documentRecord?.id || null,
        processing: {
          isValid: processingResult.isValid,
          confidence: processingResult.confidence,
          errors: processingResult.errors,
          extractedData: processingResult.extractedData,
          documentType: documentType
        },
        file: {
          originalName: req.file.originalname,
          size: req.file.size,
          uploadedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('Document processing failed:', error);
      
      // Clean up uploaded file on error
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      
      throw new AppError('Document processing failed: ' + error.message, 500, 'PROCESSING_FAILED');
    }
  })
);

// POST /api/documents/batch-process - Process multiple documents for an application
router.post('/batch-process',
  upload.array('documents', 5),
  body('applicationId').isUUID().withMessage('Valid application ID required'),
  body('documentTypes').isArray().withMessage('Document types array required'),
  body('expectedData').optional().isObject().withMessage('Expected data must be an object'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(error => `${error.path}: ${error.msg}`).join(', ');
      throw new AppError(`Validation failed: ${errorMessages}`, 400, 'VALIDATION_ERROR');
    }

    if (!req.files || req.files.length === 0) {
      throw new AppError('No document files provided', 400, 'NO_FILES');
    }

    const { applicationId, documentTypes, expectedData } = req.body;
    const parsedDocumentTypes = Array.isArray(documentTypes) ? documentTypes : JSON.parse(documentTypes);
    const parsedExpectedData = expectedData ? 
      (typeof expectedData === 'string' ? JSON.parse(expectedData) : expectedData) : {};

    if (req.files.length !== parsedDocumentTypes.length) {
      throw new AppError('Number of files must match number of document types', 400, 'MISMATCH_COUNT');
    }

    const supabase = getSupabase();
    
    // Verify application exists
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('id, customer_name, customer_id, monthly_income')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    const processingResults = [];
    const processedFiles = [];

    try {
      // Process each document
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        const documentType = parsedDocumentTypes[i];
        
        // Prepare expected data for this document type
        let docExpectedData = { ...parsedExpectedData };
        if (documentType === 'id') {
          docExpectedData.idNumber = application.customer_id;
          docExpectedData.fullName = application.customer_name;
        } else if (documentType === 'payslip') {
          docExpectedData.employeeName = application.customer_name;
          docExpectedData.monthlyIncome = application.monthly_income;
        } else if (documentType === 'bank_statement') {
          docExpectedData.accountHolderName = application.customer_name;
        }

        const processingResult = await ocrService.processDocument(
          file.path,
          documentType,
          docExpectedData
        );

        // Store individual processing result
        const { data: documentRecord, error: dbError } = await supabase
          .from('document_processing_results')
          .insert({
            id: uuidv4(),
            application_id: applicationId,
            original_filename: file.originalname,
            stored_filename: file.filename,
            file_path: file.path,
            document_type: documentType,
            processing_result: JSON.stringify(processingResult),
            is_valid: processingResult.isValid,
            confidence_score: processingResult.confidence,
            extracted_data: JSON.stringify(processingResult.extractedData),
            validation_errors: JSON.stringify(processingResult.errors),
            processed_at: new Date().toISOString()
          })
          .select()
          .single();

        if (dbError) {
          console.error('Failed to store processing result:', dbError);
        }

        processingResults.push({
          documentId: documentRecord?.id || null,
          documentType,
          fileName: file.originalname,
          isValid: processingResult.isValid,
          confidence: processingResult.confidence,
          errors: processingResult.errors,
          extractedData: processingResult.extractedData
        });

        processedFiles.push(file.path);
      }

      // Update application with processing summary
      const validDocuments = processingResults.filter(r => r.isValid).length;
      const averageConfidence = processingResults.reduce((sum, r) => sum + r.confidence, 0) / processingResults.length;
      
      const { error: updateError } = await supabase
        .from('applications')
        .update({
          document_processing_completed: true,
          document_validation_score: Math.round(averageConfidence),
          valid_documents_count: validDocuments,
          total_documents_count: processingResults.length,
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      if (updateError) {
        console.error('Failed to update application:', updateError);
      }

      res.json({
        success: true,
        applicationId,
        summary: {
          totalDocuments: processingResults.length,
          validDocuments,
          averageConfidence: Math.round(averageConfidence),
          allDocumentsValid: validDocuments === processingResults.length
        },
        results: processingResults
      });

    } catch (error) {
      console.error('Batch processing failed:', error);
      
      // Clean up uploaded files on error
      processedFiles.forEach(filePath => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
      
      throw new AppError('Batch processing failed: ' + error.message, 500, 'BATCH_PROCESSING_FAILED');
    }
  })
);

// GET /api/documents/processing-result/:documentId - Get processing result
router.get('/processing-result/:documentId',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { documentId } = req.params;
    const supabase = getSupabase();

    const { data: result, error } = await supabase
      .from('document_processing_results')
      .select('*')
      .eq('id', documentId)
      .single();

    if (error || !result) {
      throw new AppError('Processing result not found', 404, 'RESULT_NOT_FOUND');
    }

    res.json({
      success: true,
      result: {
        id: result.id,
        documentType: result.document_type,
        originalFilename: result.original_filename,
        isValid: result.is_valid,
        confidence: result.confidence_score,
        extractedData: JSON.parse(result.extracted_data || '{}'),
        errors: JSON.parse(result.validation_errors || '[]'),
        processedAt: result.processed_at
      }
    });
  })
);

// GET /api/documents/application/:applicationId/results - Get all processing results for an application
router.get('/application/:applicationId/results',
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { applicationId } = req.params;
    const supabase = getSupabase();

    const { data: results, error } = await supabase
      .from('document_processing_results')
      .select('*')
      .eq('application_id', applicationId)
      .order('processed_at', { ascending: false });

    if (error) {
      throw new AppError('Failed to fetch processing results', 500, 'DATABASE_ERROR');
    }

    const formattedResults = results.map(result => ({
      id: result.id,
      documentType: result.document_type,
      originalFilename: result.original_filename,
      isValid: result.is_valid,
      confidence: result.confidence_score,
      extractedData: JSON.parse(result.extracted_data || '{}'),
      errors: JSON.parse(result.validation_errors || '[]'),
      processedAt: result.processed_at
    }));

    res.json({
      success: true,
      applicationId,
      results: formattedResults,
      summary: {
        totalDocuments: results.length,
        validDocuments: results.filter(r => r.is_valid).length,
        averageConfidence: results.length > 0 
          ? Math.round(results.reduce((sum, r) => sum + r.confidence_score, 0) / results.length)
          : 0
      }
    });
  })
);

module.exports = router;