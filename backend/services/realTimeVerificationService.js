const crypto = require('crypto');
const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');
const identityVerificationService = require('./identityVerificationService');
const amlPepService = require('./amlPepService');
const fraudDetectionService = require('./fraudDetectionService');
const EventEmitter = require('events');

/**
 * Real-time Verification Service
 * Orchestrates all verification processes and manages status tracking
 */
class RealTimeVerificationService extends EventEmitter {
  constructor() {
    super();
    this.verificationSteps = [
      'fraud_detection',
      'identity_verification',
      'document_verification',
      'aml_pep_screening',
      'final_assessment'
    ];

    this.stepWeights = {
      fraud_detection: 0.25,
      identity_verification: 0.30,
      document_verification: 0.25,
      aml_pep_screening: 0.20
    };

    this.overallRiskThresholds = {
      low: 30,
      medium: 60,
      high: 85
    };
  }

  /**
   * Start comprehensive real-time verification process
   */
  async startVerification(applicationId, requestData, applicationData, options = {}) {
    const supabase = getSupabase();
    
    try {
      // Create verification session
      const sessionId = crypto.randomUUID();
      const { data: session, error } = await supabase
        .from('verification_sessions')
        .insert({
          id: sessionId,
          application_id: applicationId,
          status: 'initiated',
          verification_type: options.type || 'full',
          steps_completed: [],
          steps_failed: [],
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Emit verification started event
      this.emit('verification_started', {
        sessionId,
        applicationId,
        timestamp: new Date().toISOString()
      });

      // Start verification steps
      const results = await this.executeVerificationSteps(
        sessionId,
        applicationId,
        requestData,
        applicationData,
        options
      );

      // Calculate overall assessment
      const assessment = this.calculateOverallAssessment(results);

      // Update session with final results
      await supabase
        .from('verification_sessions')
        .update({
          status: 'completed',
          overall_risk_score: assessment.overallRiskScore,
          overall_risk_level: assessment.overallRiskLevel,
          verification_results: results,
          assessment: assessment,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      // Update application with final verification status
      await this.updateApplicationVerificationStatus(applicationId, assessment);

      // Emit verification completed event
      this.emit('verification_completed', {
        sessionId,
        applicationId,
        assessment,
        timestamp: new Date().toISOString()
      });

      return {
        sessionId,
        status: 'completed',
        assessment,
        results,
        recommendations: assessment.recommendations
      };

    } catch (error) {
      console.error('Real-time verification failed:', error);
      
      // Emit verification failed event
      this.emit('verification_failed', {
        applicationId,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      throw new AppError('Real-time verification failed', 500, 'VERIFICATION_FAILED');
    }
  }

  /**
   * Execute all verification steps
   */
  async executeVerificationSteps(sessionId, applicationId, requestData, applicationData, options) {
    const results = {};
    const supabase = getSupabase();

    for (const step of this.verificationSteps) {
      if (step === 'final_assessment') continue; // Skip final assessment step
      
      try {
        // Update session with current step
        await this.updateSessionStep(sessionId, step, 'in_progress');
        
        // Emit step started event
        this.emit('verification_step_started', {
          sessionId,
          applicationId,
          step,
          timestamp: new Date().toISOString()
        });

        let stepResult;
        
        switch (step) {
          case 'fraud_detection':
            stepResult = await fraudDetectionService.analyzeFraud(
              applicationId,
              requestData,
              applicationData
            );
            break;
            
          case 'identity_verification':
            if (options.skipIdentityVerification) {
              stepResult = { status: 'skipped', reason: 'Manual override' };
            } else {
              stepResult = await identityVerificationService.initiateVerification(
                applicationId,
                {
                  firstName: applicationData.firstName,
                  lastName: applicationData.lastName,
                  dateOfBirth: applicationData.dateOfBirth,
                  country: applicationData.country || 'KE',
                  documentType: applicationData.documentType || 'passport'
                }
              );
            }
            break;
            
          case 'document_verification':
            // This would integrate with existing document processing
            stepResult = await this.performDocumentVerification(applicationId, applicationData);
            break;
            
          case 'aml_pep_screening':
            stepResult = await amlPepService.performScreening(
              applicationId,
              {
                name: `${applicationData.firstName} ${applicationData.lastName}`,
                country: applicationData.country || 'KE',
                dateOfBirth: applicationData.dateOfBirth
              }
            );
            break;
            
          default:
            throw new Error(`Unknown verification step: ${step}`);
        }

        results[step] = stepResult;
        
        // Update session with completed step
        await this.updateSessionStep(sessionId, step, 'completed');
        
        // Emit step completed event
        this.emit('verification_step_completed', {
          sessionId,
          applicationId,
          step,
          result: stepResult,
          timestamp: new Date().toISOString()
        });

        // Check if we should stop verification early (high risk)
        if (this.shouldStopVerification(stepResult)) {
          console.log(`Stopping verification early due to high risk in step: ${step}`);
          break;
        }

      } catch (error) {
        console.error(`Verification step ${step} failed:`, error);
        
        results[step] = {
          status: 'failed',
          error: error.message,
          timestamp: new Date().toISOString()
        };
        
        // Update session with failed step
        await this.updateSessionStep(sessionId, step, 'failed');
        
        // Emit step failed event
        this.emit('verification_step_failed', {
          sessionId,
          applicationId,
          step,
          error: error.message,
          timestamp: new Date().toISOString()
        });

        // Continue with other steps unless it's a critical failure
        if (this.isCriticalStep(step)) {
          throw error;
        }
      }
    }

    return results;
  }

  /**
   * Perform document verification (integrates with existing system)
   */
  async performDocumentVerification(applicationId, applicationData) {
    const supabase = getSupabase();
    
    try {
      // Get existing document processing results
      const { data: documents } = await supabase
        .from('document_processing_results')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false });

      if (!documents || documents.length === 0) {
        return {
          status: 'pending',
          message: 'No documents processed yet',
          riskScore: 50,
          riskLevel: 'medium'
        };
      }

      // Analyze document verification results
      const latestDocument = documents[0];
      const isValid = latestDocument.is_valid;
      const confidence = latestDocument.confidence_score || 0;
      
      let riskScore = 0;
      let riskLevel = 'low';
      
      if (!isValid) {
        riskScore = 80;
        riskLevel = 'high';
      } else if (confidence < 0.7) {
        riskScore = 60;
        riskLevel = 'medium';
      } else {
        riskScore = 20;
        riskLevel = 'low';
      }

      return {
        status: 'completed',
        isValid,
        confidence,
        riskScore,
        riskLevel,
        documentType: latestDocument.document_type,
        extractedData: latestDocument.extracted_data,
        processingResults: documents
      };
      
    } catch (error) {
      console.error('Document verification failed:', error);
      return {
        status: 'failed',
        error: error.message,
        riskScore: 70,
        riskLevel: 'high'
      };
    }
  }

  /**
   * Calculate overall assessment from all verification results
   */
  calculateOverallAssessment(results) {
    let totalWeightedScore = 0;
    let totalWeight = 0;
    const failedSteps = [];
    const completedSteps = [];
    const recommendations = new Set();

    // Calculate weighted risk score
    for (const [step, result] of Object.entries(results)) {
      if (this.stepWeights[step] && result.status !== 'failed') {
        const stepScore = this.extractRiskScore(result);
        totalWeightedScore += stepScore * this.stepWeights[step];
        totalWeight += this.stepWeights[step];
        completedSteps.push(step);
        
        // Collect recommendations
        if (result.recommendations) {
          result.recommendations.forEach(rec => recommendations.add(rec));
        }
      } else if (result.status === 'failed') {
        failedSteps.push(step);
        // Add penalty for failed steps
        totalWeightedScore += 70 * (this.stepWeights[step] || 0.1);
        totalWeight += this.stepWeights[step] || 0.1;
      }
    }

    // Calculate final score
    const overallRiskScore = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 50;
    const overallRiskLevel = this.determineOverallRiskLevel(overallRiskScore);
    
    // Generate overall recommendations
    const overallRecommendations = this.generateOverallRecommendations(
      overallRiskLevel,
      results,
      failedSteps
    );
    
    // Combine with step-specific recommendations
    overallRecommendations.forEach(rec => recommendations.add(rec));

    return {
      overallRiskScore,
      overallRiskLevel,
      completedSteps,
      failedSteps,
      recommendations: Array.from(recommendations),
      stepBreakdown: this.generateStepBreakdown(results),
      verificationComplete: failedSteps.length === 0,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Extract risk score from step result
   */
  extractRiskScore(result) {
    if (result.fraudScore !== undefined) return result.fraudScore;
    if (result.riskScore !== undefined) return result.riskScore;
    if (result.risk_score !== undefined) return result.risk_score;
    if (result.status === 'completed') return 20;
    if (result.status === 'failed') return 80;
    return 50; // Default for unknown status
  }

  /**
   * Determine overall risk level
   */
  determineOverallRiskLevel(score) {
    if (score >= this.overallRiskThresholds.high) return 'high';
    if (score >= this.overallRiskThresholds.medium) return 'medium';
    return 'low';
  }

  /**
   * Generate overall recommendations
   */
  generateOverallRecommendations(riskLevel, results, failedSteps) {
    const recommendations = [];

    switch (riskLevel) {
      case 'high':
        recommendations.push('REJECT_APPLICATION');
        recommendations.push('ESCALATE_TO_SENIOR_STAFF');
        recommendations.push('DETAILED_INVESTIGATION');
        break;
      case 'medium':
        recommendations.push('MANUAL_REVIEW_REQUIRED');
        recommendations.push('ADDITIONAL_DOCUMENTATION');
        recommendations.push('ENHANCED_MONITORING');
        break;
      case 'low':
        recommendations.push('APPROVE_APPLICATION');
        recommendations.push('STANDARD_MONITORING');
        break;
    }

    // Add recommendations based on failed steps
    if (failedSteps.includes('fraud_detection')) {
      recommendations.push('INVESTIGATE_FRAUD_INDICATORS');
    }
    if (failedSteps.includes('identity_verification')) {
      recommendations.push('REQUEST_ALTERNATIVE_ID_VERIFICATION');
    }
    if (failedSteps.includes('aml_pep_screening')) {
      recommendations.push('COMPLIANCE_REVIEW_REQUIRED');
    }
    if (failedSteps.includes('document_verification')) {
      recommendations.push('REQUEST_ADDITIONAL_DOCUMENTS');
    }

    return recommendations;
  }

  /**
   * Generate step breakdown for reporting
   */
  generateStepBreakdown(results) {
    const breakdown = {};
    
    for (const [step, result] of Object.entries(results)) {
      breakdown[step] = {
        status: result.status || 'unknown',
        riskScore: this.extractRiskScore(result),
        riskLevel: result.riskLevel || result.risk_level || 'unknown',
        weight: this.stepWeights[step] || 0,
        completedAt: result.timestamp || new Date().toISOString()
      };
    }
    
    return breakdown;
  }

  /**
   * Check if verification should stop early
   */
  shouldStopVerification(stepResult) {
    // Stop if fraud score is extremely high
    if (stepResult.fraudScore && stepResult.fraudScore >= 90) {
      return true;
    }
    
    // Stop if AML/PEP risk is high with sanctions matches
    if (stepResult.riskLevel === 'high' && stepResult.matches) {
      const hasSanctions = stepResult.matches.some(match => 
        match.categories && match.categories.some(cat => 
          cat.toLowerCase().includes('sanction')
        )
      );
      if (hasSanctions) return true;
    }
    
    return false;
  }

  /**
   * Check if a step is critical for verification
   */
  isCriticalStep(step) {
    const criticalSteps = ['fraud_detection', 'aml_pep_screening'];
    return criticalSteps.includes(step);
  }

  /**
   * Update session step status
   */
  async updateSessionStep(sessionId, step, status) {
    const supabase = getSupabase();
    
    try {
      const { data: session } = await supabase
        .from('verification_sessions')
        .select('steps_completed, steps_failed')
        .eq('id', sessionId)
        .single();

      if (session) {
        const stepsCompleted = session.steps_completed || [];
        const stepsFailed = session.steps_failed || [];
        
        if (status === 'completed' && !stepsCompleted.includes(step)) {
          stepsCompleted.push(step);
        } else if (status === 'failed' && !stepsFailed.includes(step)) {
          stepsFailed.push(step);
        }
        
        await supabase
          .from('verification_sessions')
          .update({
            steps_completed: stepsCompleted,
            steps_failed: stepsFailed,
            current_step: status === 'in_progress' ? step : null,
            updated_at: new Date().toISOString()
          })
          .eq('id', sessionId);
      }
    } catch (error) {
      console.error('Failed to update session step:', error);
    }
  }

  /**
   * Update application verification status
   */
  async updateApplicationVerificationStatus(applicationId, assessment) {
    const supabase = getSupabase();
    
    try {
      const status = this.determineApplicationStatus(assessment);
      
      await supabase
        .from('applications')
        .update({
          verification_status: status,
          overall_risk_score: assessment.overallRiskScore,
          overall_risk_level: assessment.overallRiskLevel,
          verification_completed: assessment.verificationComplete,
          verification_completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      // Trigger workflow processing
      try {
        const workflowEngine = require('./workflowEngine');
        const { data: application } = await supabase
          .from('applications')
          .select('*')
          .eq('id', applicationId)
          .single();
        
        if (application) {
          await workflowEngine.processApplication(application);
        }
      } catch (workflowError) {
        console.error('Workflow processing error:', workflowError);
      }
      
    } catch (error) {
      console.error('Failed to update application verification status:', error);
    }
  }

  /**
   * Determine application status based on assessment
   */
  determineApplicationStatus(assessment) {
    if (!assessment.verificationComplete) {
      return 'verification_incomplete';
    }
    
    switch (assessment.overallRiskLevel) {
      case 'high':
        return 'rejected';
      case 'medium':
        return 'pending_review';
      case 'low':
        return 'approved';
      default:
        return 'pending_review';
    }
  }

  /**
   * Get verification session status
   */
  async getVerificationStatus(sessionId) {
    const supabase = getSupabase();
    
    const { data: session, error } = await supabase
      .from('verification_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (error || !session) {
      throw new AppError('Verification session not found', 404, 'SESSION_NOT_FOUND');
    }

    return session;
  }

  /**
   * Get verification results for application
   */
  async getApplicationVerificationResults(applicationId) {
    const supabase = getSupabase();
    
    const { data: sessions, error } = await supabase
      .from('verification_sessions')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError('Failed to fetch verification results', 500, 'FETCH_FAILED');
    }

    return sessions || [];
  }

  /**
   * Retry failed verification steps
   */
  async retryVerification(sessionId, steps = null) {
    const supabase = getSupabase();
    
    try {
      const session = await this.getVerificationStatus(sessionId);
      
      if (session.status === 'completed') {
        throw new AppError('Cannot retry completed verification', 400, 'VERIFICATION_COMPLETED');
      }

      const stepsToRetry = steps || session.steps_failed || [];
      
      if (stepsToRetry.length === 0) {
        throw new AppError('No failed steps to retry', 400, 'NO_FAILED_STEPS');
      }

      // Get application data
      const { data: application } = await supabase
        .from('applications')
        .select('*')
        .eq('id', session.application_id)
        .single();

      if (!application) {
        throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
      }

      // Retry verification with specific steps
      const results = await this.startVerification(
        session.application_id,
        session.request_data || {},
        application,
        { retrySteps: stepsToRetry }
      );

      return results;
      
    } catch (error) {
      console.error('Verification retry failed:', error);
      throw error;
    }
  }
}

module.exports = new RealTimeVerificationService();