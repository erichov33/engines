const axios = require('axios');
const crypto = require('crypto');
const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * Identity Verification Service
 * Integrates with multiple third-party providers for comprehensive identity verification
 */
class IdentityVerificationService {
  constructor() {
    this.providers = {
      jumio: {
        apiUrl: process.env.JUMIO_API_URL || 'https://netverify.com/api/netverify/v2',
        apiToken: process.env.JUMIO_API_TOKEN,
        apiSecret: process.env.JUMIO_API_SECRET,
        enabled: process.env.JUMIO_ENABLED === 'true'
      },
      onfido: {
        apiUrl: process.env.ONFIDO_API_URL || 'https://api.onfido.com/v3.6',
        apiToken: process.env.ONFIDO_API_TOKEN,
        enabled: process.env.ONFIDO_ENABLED === 'true'
      },
      veriff: {
        apiUrl: process.env.VERIFF_API_URL || 'https://stationapi.veriff.com/v1',
        apiKey: process.env.VERIFF_API_KEY,
        apiSecret: process.env.VERIFF_API_SECRET,
        enabled: process.env.VERIFF_ENABLED === 'true'
      }
    };
  }

  /**
   * Start identity verification process
   */
  async startVerification(applicationId, customerData, options = {}) {
    const supabase = getSupabase();
    
    try {
      // Create verification record
      const verificationId = crypto.randomUUID();
      const { data: verification, error } = await supabase
        .from('identity_verifications')
        .insert({
          id: verificationId,
          application_id: applicationId,
          status: 'initiated',
          provider: options.provider || 'auto',
          customer_data: customerData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Choose provider based on availability and configuration
      const provider = await this.selectProvider(options.provider);
      
      let providerResponse;
      switch (provider) {
        case 'jumio':
          providerResponse = await this.initiateJumioVerification(verificationId, customerData);
          break;
        case 'onfido':
          providerResponse = await this.initiateOnfidoVerification(verificationId, customerData);
          break;
        case 'veriff':
          providerResponse = await this.initiateVeriffVerification(verificationId, customerData);
          break;
        default:
          throw new AppError('No verification provider available', 500, 'NO_PROVIDER');
      }

      // Update verification with provider response
      await supabase
        .from('identity_verifications')
        .update({
          provider_verification_id: providerResponse.verificationId,
          provider_session_url: providerResponse.sessionUrl,
          provider_response: providerResponse,
          status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('id', verificationId);

      return {
        verificationId,
        sessionUrl: providerResponse.sessionUrl,
        provider,
        status: 'pending'
      };

    } catch (error) {
      console.error('Identity verification initiation failed:', error);
      throw new AppError('Failed to start identity verification', 500, 'VERIFICATION_FAILED');
    }
  }

  /**
   * Initiate Jumio verification
   */
  async initiateJumioVerification(verificationId, customerData) {
    if (!this.providers.jumio.enabled) {
      throw new AppError('Jumio provider not enabled', 400, 'PROVIDER_DISABLED');
    }

    const authString = Buffer.from(
      `${this.providers.jumio.apiToken}:${this.providers.jumio.apiSecret}`
    ).toString('base64');

    const payload = {
      customerInternalReference: verificationId,
      userReference: customerData.id || verificationId,
      successUrl: `${process.env.FRONTEND_URL}/verification/success`,
      errorUrl: `${process.env.FRONTEND_URL}/verification/error`,
      callbackUrl: `${process.env.BACKEND_URL}/api/verification/webhook/jumio`,
      reportingCriteria: verificationId,
      locale: 'en',
      presets: [
        {
          index: 1,
          country: customerData.country || 'KE',
          type: 'ID_CARD'
        }
      ]
    };

    try {
      const response = await axios.post(
        `${this.providers.jumio.apiUrl}/initiateNetverify`,
        payload,
        {
          headers: {
            'Authorization': `Basic ${authString}`,
            'Content-Type': 'application/json',
            'User-Agent': 'Zinduka-MVP/1.0'
          }
        }
      );

      return {
        verificationId: response.data.jumioIdScanReference,
        sessionUrl: response.data.redirectUrl,
        provider: 'jumio'
      };
    } catch (error) {
      console.error('Jumio verification failed:', error.response?.data || error.message);
      throw new AppError('Jumio verification initiation failed', 500, 'JUMIO_ERROR');
    }
  }

  /**
   * Initiate Onfido verification
   */
  async initiateOnfidoVerification(verificationId, customerData) {
    if (!this.providers.onfido.enabled) {
      throw new AppError('Onfido provider not enabled', 400, 'PROVIDER_DISABLED');
    }

    try {
      // Create applicant
      const applicantResponse = await axios.post(
        `${this.providers.onfido.apiUrl}/applicants`,
        {
          first_name: customerData.firstName || customerData.name?.split(' ')[0],
          last_name: customerData.lastName || customerData.name?.split(' ').slice(1).join(' '),
          email: customerData.email,
          phone_number: customerData.phone,
          country: customerData.country || 'KE'
        },
        {
          headers: {
            'Authorization': `Token token=${this.providers.onfido.apiToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const applicantId = applicantResponse.data.id;

      // Create SDK token
      const tokenResponse = await axios.post(
        `${this.providers.onfido.apiUrl}/sdk_token`,
        {
          applicant_id: applicantId,
          referrer: process.env.FRONTEND_URL
        },
        {
          headers: {
            'Authorization': `Token token=${this.providers.onfido.apiToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        verificationId: applicantId,
        sessionUrl: `${process.env.FRONTEND_URL}/verification/onfido?token=${tokenResponse.data.token}`,
        provider: 'onfido',
        sdkToken: tokenResponse.data.token
      };
    } catch (error) {
      console.error('Onfido verification failed:', error.response?.data || error.message);
      throw new AppError('Onfido verification initiation failed', 500, 'ONFIDO_ERROR');
    }
  }

  /**
   * Initiate Veriff verification
   */
  async initiateVeriffVerification(verificationId, customerData) {
    if (!this.providers.veriff.enabled) {
      throw new AppError('Veriff provider not enabled', 400, 'PROVIDER_DISABLED');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const payload = {
      verification: {
        callback: `${process.env.BACKEND_URL}/api/verification/webhook/veriff`,
        person: {
          firstName: customerData.firstName || customerData.name?.split(' ')[0],
          lastName: customerData.lastName || customerData.name?.split(' ').slice(1).join(' '),
          idNumber: customerData.idNumber
        },
        vendorData: verificationId,
        timestamp
      }
    };

    // Create signature
    const signature = crypto
      .createHmac('sha256', this.providers.veriff.apiSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    try {
      const response = await axios.post(
        `${this.providers.veriff.apiUrl}/sessions`,
        payload,
        {
          headers: {
            'X-AUTH-CLIENT': this.providers.veriff.apiKey,
            'X-HMAC-SIGNATURE': signature,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        verificationId: response.data.verification.id,
        sessionUrl: response.data.verification.url,
        provider: 'veriff'
      };
    } catch (error) {
      console.error('Veriff verification failed:', error.response?.data || error.message);
      throw new AppError('Veriff verification initiation failed', 500, 'VERIFF_ERROR');
    }
  }

  /**
   * Select best available provider
   */
  async selectProvider(preferredProvider) {
    if (preferredProvider && this.providers[preferredProvider]?.enabled) {
      return preferredProvider;
    }

    // Auto-select based on availability
    const availableProviders = Object.keys(this.providers)
      .filter(provider => this.providers[provider].enabled);

    if (availableProviders.length === 0) {
      throw new AppError('No verification providers available', 500, 'NO_PROVIDERS');
    }

    // Return first available provider (can be enhanced with load balancing)
    return availableProviders[0];
  }

  /**
   * Process webhook from verification provider
   */
  async processWebhook(provider, payload, signature) {
    const supabase = getSupabase();

    try {
      // Verify webhook signature
      const isValid = await this.verifyWebhookSignature(provider, payload, signature);
      if (!isValid) {
        throw new AppError('Invalid webhook signature', 400, 'INVALID_SIGNATURE');
      }

      let verificationResult;
      switch (provider) {
        case 'jumio':
          verificationResult = await this.processJumioWebhook(payload);
          break;
        case 'onfido':
          verificationResult = await this.processOnfidoWebhook(payload);
          break;
        case 'veriff':
          verificationResult = await this.processVeriffWebhook(payload);
          break;
        default:
          throw new AppError('Unknown provider', 400, 'UNKNOWN_PROVIDER');
      }

      // Update verification record
      await supabase
        .from('identity_verifications')
        .update({
          status: verificationResult.status,
          result: verificationResult.result,
          confidence_score: verificationResult.confidence,
          provider_webhook_data: payload,
          completed_at: verificationResult.status === 'completed' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('provider_verification_id', verificationResult.verificationId);

      // Trigger application workflow if verification completed
      if (verificationResult.status === 'completed') {
        await this.triggerApplicationWorkflow(verificationResult.verificationId, verificationResult);
      }

      return verificationResult;
    } catch (error) {
      console.error('Webhook processing failed:', error);
      throw error;
    }
  }

  /**
   * Verify webhook signature
   */
  async verifyWebhookSignature(provider, payload, signature) {
    switch (provider) {
      case 'jumio':
        // Jumio uses IP whitelist, not signature verification
        return true;
      case 'onfido':
        const expectedSignature = crypto
          .createHmac('sha256', this.providers.onfido.webhookSecret)
          .update(JSON.stringify(payload))
          .digest('hex');
        return signature === expectedSignature;
      case 'veriff':
        const veriffSignature = crypto
          .createHmac('sha256', this.providers.veriff.apiSecret)
          .update(JSON.stringify(payload))
          .digest('hex');
        return signature === veriffSignature;
      default:
        return false;
    }
  }

  /**
   * Process Jumio webhook
   */
  async processJumioWebhook(payload) {
    const status = payload.verificationStatus === 'APPROVED_VERIFIED' ? 'completed' : 'failed';
    const confidence = payload.verificationStatus === 'APPROVED_VERIFIED' ? 95 : 0;

    return {
      verificationId: payload.jumioIdScanReference,
      status,
      confidence,
      result: {
        verified: status === 'completed',
        reason: payload.rejectReason || null,
        extractedData: {
          firstName: payload.firstName,
          lastName: payload.lastName,
          idNumber: payload.idNumber,
          dateOfBirth: payload.dob,
          country: payload.country
        }
      }
    };
  }

  /**
   * Process Onfido webhook
   */
  async processOnfidoWebhook(payload) {
    const status = payload.status === 'complete' && payload.result === 'clear' ? 'completed' : 'failed';
    const confidence = status === 'completed' ? 90 : 0;

    return {
      verificationId: payload.object.id,
      status,
      confidence,
      result: {
        verified: status === 'completed',
        reason: payload.result !== 'clear' ? payload.sub_result : null,
        extractedData: payload.properties || {}
      }
    };
  }

  /**
   * Process Veriff webhook
   */
  async processVeriffWebhook(payload) {
    const status = payload.status === 'approved' ? 'completed' : 'failed';
    const confidence = status === 'completed' ? 92 : 0;

    return {
      verificationId: payload.id,
      status,
      confidence,
      result: {
        verified: status === 'completed',
        reason: payload.reason || null,
        extractedData: payload.person || {}
      }
    };
  }

  /**
   * Trigger application workflow after verification
   */
  async triggerApplicationWorkflow(verificationId, result) {
    const supabase = getSupabase();
    
    try {
      // Get application ID from verification
      const { data: verification } = await supabase
        .from('identity_verifications')
        .select('application_id')
        .eq('id', verificationId)
        .single();

      if (verification?.application_id) {
        // Update application with verification result
        await supabase
          .from('applications')
          .update({
            identity_verification_status: result.result.verified ? 'verified' : 'failed',
            identity_verification_score: result.confidence,
            updated_at: new Date().toISOString()
          })
          .eq('id', verification.application_id);

        // Trigger workflow engine (if available)
        try {
          const workflowEngine = require('./workflowEngine');
          const { data: application } = await supabase
            .from('applications')
            .select('*')
            .eq('id', verification.application_id)
            .single();
          
          if (application) {
            await workflowEngine.processApplication(application);
          }
        } catch (workflowError) {
          console.error('Workflow processing error:', workflowError);
        }
      }
    } catch (error) {
      console.error('Failed to trigger application workflow:', error);
    }
  }

  /**
   * Get verification status
   */
  async getVerificationStatus(verificationId) {
    const supabase = getSupabase();
    
    const { data: verification, error } = await supabase
      .from('identity_verifications')
      .select('*')
      .eq('id', verificationId)
      .single();

    if (error || !verification) {
      throw new AppError('Verification not found', 404, 'VERIFICATION_NOT_FOUND');
    }

    return verification;
  }
}

module.exports = new IdentityVerificationService();