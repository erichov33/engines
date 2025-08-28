const crypto = require('crypto');
const { supabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * Biometric Verification Service
 * Handles liveness detection, face matching, and biometric analysis
 */
class BiometricVerificationService {
  constructor() {
    this.providers = {
      facetec: {
        name: 'FaceTec',
        capabilities: ['liveness', 'face_match', '3d_face_map'],
        accuracy: 0.99
      },
      aws_rekognition: {
        name: 'AWS Rekognition',
        capabilities: ['face_match', 'face_analysis', 'emotion_detection'],
        accuracy: 0.95
      },
      microsoft_face: {
        name: 'Microsoft Face API',
        capabilities: ['face_match', 'face_verification', 'age_detection'],
        accuracy: 0.94
      }
    };
  }

  /**
   * Initiate biometric verification session
   */
  async initiateBiometricVerification(applicationId, customerData, options = {}) {
    try {
      const sessionId = crypto.randomUUID();
      const provider = options.provider || 'facetec';
      
      if (!this.providers[provider]) {
        throw new AppError('Invalid biometric provider', 400);
      }

      // Create verification session
      const session = {
        id: sessionId,
        application_id: applicationId,
        provider: provider,
        customer_data: customerData,
        status: 'initiated',
        verification_types: options.verificationTypes || ['liveness', 'face_match'],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        metadata: {
          device_info: options.deviceInfo,
          session_config: this._generateSessionConfig(provider, options)
        }
      };

      // Store session in database
      const { data, error } = await supabase
        .from('biometric_verifications')
        .insert([session])
        .select()
        .single();

      if (error) {
        throw new AppError('Failed to create biometric verification session', 500);
      }

      // Generate session token and SDK configuration
      const sessionToken = this._generateSessionToken(sessionId, provider);
      const sdkConfig = this._generateSDKConfig(provider, sessionId, options);

      return {
        sessionId,
        sessionToken,
        provider,
        sdkConfig,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
        verificationUrl: `${process.env.FRONTEND_URL}/verification/biometric/${sessionId}`
      };
    } catch (error) {
      console.error('Error initiating biometric verification:', error);
      throw error;
    }
  }

  /**
   * Process liveness detection
   */
  async processLivenessDetection(sessionId, livenessData) {
    try {
      const session = await this._getVerificationSession(sessionId);
      
      if (!session) {
        throw new AppError('Verification session not found', 404);
      }

      // Simulate liveness detection analysis
      const livenessResult = await this._analyzeLiveness(livenessData, session.provider);
      
      // Update session with liveness result
      await this._updateSessionResult(sessionId, 'liveness', livenessResult);

      return {
        sessionId,
        verificationType: 'liveness',
        result: livenessResult,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error processing liveness detection:', error);
      throw error;
    }
  }

  /**
   * Process face matching
   */
  async processFaceMatching(sessionId, faceImages) {
    try {
      const session = await this._getVerificationSession(sessionId);
      
      if (!session) {
        throw new AppError('Verification session not found', 404);
      }

      // Simulate face matching analysis
      const faceMatchResult = await this._analyzeFaceMatch(faceImages, session.provider);
      
      // Update session with face match result
      await this._updateSessionResult(sessionId, 'face_match', faceMatchResult);

      return {
        sessionId,
        verificationType: 'face_match',
        result: faceMatchResult,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error processing face matching:', error);
      throw error;
    }
  }

  /**
   * Get verification session status
   */
  async getVerificationStatus(sessionId) {
    try {
      const { data: session, error } = await supabase
        .from('biometric_verifications')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (error || !session) {
        throw new AppError('Verification session not found', 404);
      }

      return {
        sessionId: session.id,
        status: session.status,
        provider: session.provider,
        verificationTypes: session.verification_types,
        results: session.results || {},
        overallScore: session.overall_score,
        recommendation: session.recommendation,
        createdAt: session.created_at,
        updatedAt: session.updated_at,
        completedAt: session.completed_at
      };
    } catch (error) {
      console.error('Error getting verification status:', error);
      throw error;
    }
  }

  /**
   * Complete biometric verification
   */
  async completeVerification(sessionId) {
    try {
      const session = await this._getVerificationSession(sessionId);
      
      if (!session) {
        throw new AppError('Verification session not found', 404);
      }

      // Calculate overall verification score
      const overallScore = this._calculateOverallScore(session.results || {});
      const recommendation = this._generateRecommendation(overallScore, session.results || {});

      // Update session as completed
      const { data, error } = await supabase
        .from('biometric_verifications')
        .update({
          status: 'completed',
          overall_score: overallScore,
          recommendation: recommendation,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)
        .select()
        .single();

      if (error) {
        throw new AppError('Failed to complete verification', 500);
      }

      return {
        sessionId,
        status: 'completed',
        overallScore,
        recommendation,
        results: session.results,
        completedAt: data.completed_at
      };
    } catch (error) {
      console.error('Error completing verification:', error);
      throw error;
    }
  }

  /**
   * Generate session configuration
   */
  _generateSessionConfig(provider, options) {
    const baseConfig = {
      timeout: 300000, // 5 minutes
      retryAttempts: 3,
      qualityThreshold: 0.8
    };

    switch (provider) {
      case 'facetec':
        return {
          ...baseConfig,
          livenessCheckType: '3d',
          faceMapEncryption: true,
          auditTrailType: 'full'
        };
      case 'aws_rekognition':
        return {
          ...baseConfig,
          similarityThreshold: 90,
          faceMatchThreshold: 95
        };
      case 'microsoft_face':
        return {
          ...baseConfig,
          confidenceThreshold: 0.9,
          returnFaceAttributes: ['age', 'emotion', 'glasses']
        };
      default:
        return baseConfig;
    }
  }

  /**
   * Generate session token
   */
  _generateSessionToken(sessionId, provider) {
    const payload = {
      sessionId,
      provider,
      timestamp: Date.now(),
      nonce: crypto.randomBytes(16).toString('hex')
    };

    return crypto
      .createHmac('sha256', process.env.BIOMETRIC_SECRET || 'default-secret')
      .update(JSON.stringify(payload))
      .digest('hex');
  }

  /**
   * Generate SDK configuration
   */
  _generateSDKConfig(provider, sessionId, options) {
    const baseConfig = {
      sessionId,
      apiEndpoint: `${process.env.API_BASE_URL}/api/verification/biometric`,
      environment: process.env.NODE_ENV || 'development'
    };

    switch (provider) {
      case 'facetec':
        return {
          ...baseConfig,
          deviceKeyIdentifier: process.env.FACETEC_DEVICE_KEY || 'demo-key',
          publicFaceMapEncryptionKey: process.env.FACETEC_ENCRYPTION_KEY || 'demo-encryption-key',
          productionKeyText: process.env.FACETEC_PRODUCTION_KEY || 'demo-production-key'
        };
      case 'aws_rekognition':
        return {
          ...baseConfig,
          region: process.env.AWS_REGION || 'us-east-1',
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
        };
      case 'microsoft_face':
        return {
          ...baseConfig,
          subscriptionKey: process.env.MICROSOFT_FACE_KEY,
          endpoint: process.env.MICROSOFT_FACE_ENDPOINT
        };
      default:
        return baseConfig;
    }
  }

  /**
   * Analyze liveness detection
   */
  async _analyzeLiveness(livenessData, provider) {
    // Simulate liveness analysis based on provider
    const mockAnalysis = {
      isLive: Math.random() > 0.1, // 90% success rate
      confidence: 0.85 + Math.random() * 0.14, // 0.85-0.99
      qualityScore: 0.8 + Math.random() * 0.19, // 0.8-0.99
      challenges: {
        eyeBlink: Math.random() > 0.2,
        headMovement: Math.random() > 0.15,
        smileDetection: Math.random() > 0.25
      },
      riskFactors: []
    };

    // Add risk factors for failed challenges
    if (!mockAnalysis.challenges.eyeBlink) {
      mockAnalysis.riskFactors.push('No eye blink detected');
    }
    if (!mockAnalysis.challenges.headMovement) {
      mockAnalysis.riskFactors.push('Insufficient head movement');
    }
    if (!mockAnalysis.challenges.smileDetection) {
      mockAnalysis.riskFactors.push('Smile challenge failed');
    }

    return {
      provider,
      analysis: mockAnalysis,
      score: mockAnalysis.isLive ? mockAnalysis.confidence : 0.1,
      status: mockAnalysis.isLive ? 'passed' : 'failed',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Analyze face matching
   */
  async _analyzeFaceMatch(faceImages, provider) {
    // Simulate face matching analysis
    const similarity = 0.7 + Math.random() * 0.29; // 0.7-0.99
    const threshold = 0.85;
    
    const mockAnalysis = {
      similarity,
      threshold,
      isMatch: similarity >= threshold,
      faceQuality: {
        lighting: 0.8 + Math.random() * 0.19,
        sharpness: 0.75 + Math.random() * 0.24,
        pose: 0.85 + Math.random() * 0.14
      },
      landmarks: {
        eyesDetected: Math.random() > 0.05,
        noseDetected: Math.random() > 0.03,
        mouthDetected: Math.random() > 0.04
      }
    };

    return {
      provider,
      analysis: mockAnalysis,
      score: mockAnalysis.isMatch ? similarity : 0.2,
      status: mockAnalysis.isMatch ? 'passed' : 'failed',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get verification session
   */
  async _getVerificationSession(sessionId) {
    const { data, error } = await supabase
      .from('biometric_verifications')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (error) {
      return null;
    }

    return data;
  }

  /**
   * Update session result
   */
  async _updateSessionResult(sessionId, verificationType, result) {
    const session = await this._getVerificationSession(sessionId);
    const results = session.results || {};
    results[verificationType] = result;

    const { error } = await supabase
      .from('biometric_verifications')
      .update({
        results,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      throw new AppError('Failed to update verification result', 500);
    }
  }

  /**
   * Calculate overall verification score
   */
  _calculateOverallScore(results) {
    const scores = [];
    const weights = {
      liveness: 0.6,
      face_match: 0.4
    };

    for (const [type, result] of Object.entries(results)) {
      if (weights[type] && result.score !== undefined) {
        scores.push(result.score * weights[type]);
      }
    }

    return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) : 0;
  }

  /**
   * Generate recommendation
   */
  _generateRecommendation(overallScore, results) {
    if (overallScore >= 0.9) {
      return {
        decision: 'approve',
        confidence: 'high',
        reason: 'All biometric verifications passed with high confidence'
      };
    } else if (overallScore >= 0.7) {
      return {
        decision: 'approve',
        confidence: 'medium',
        reason: 'Biometric verifications passed with acceptable confidence'
      };
    } else if (overallScore >= 0.5) {
      return {
        decision: 'review',
        confidence: 'low',
        reason: 'Some biometric verifications failed or have low confidence'
      };
    } else {
      return {
        decision: 'reject',
        confidence: 'high',
        reason: 'Multiple biometric verifications failed'
      };
    }
  }
}

module.exports = new BiometricVerificationService();