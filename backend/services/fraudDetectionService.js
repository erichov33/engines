const crypto = require('crypto');
const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

// Mock implementations for external dependencies
const mockGeoip = {
  lookup: (ip) => {
    // Mock geolocation data
    return {
      country: 'US',
      region: 'CA',
      city: 'San Francisco',
      ll: [37.7749, -122.4194],
      timezone: 'America/Los_Angeles'
    };
  }
};

const mockUseragent = {
  parse: (userAgentString) => {
    // Basic user agent parsing
    return {
      family: userAgentString.includes('Chrome') ? 'Chrome' : 'Unknown',
      major: '100',
      minor: '0',
      patch: '0',
      os: {
        family: userAgentString.includes('Windows') ? 'Windows' : 
                userAgentString.includes('Mac') ? 'Mac OS X' : 'Unknown'
      }
    };
  }
};

/**
 * Fraud Detection Service
 * Implements device fingerprinting, behavioral analysis, and fraud scoring
 */
class FraudDetectionService {
  constructor() {
    this.riskFactors = {
      // Device and browser risks
      unknownDevice: 15,
      vpnDetected: 25,
      proxyDetected: 20,
      torDetected: 30,
      suspiciousUserAgent: 10,
      
      // Behavioral risks
      rapidFormFilling: 20,
      multipleApplications: 25,
      unusualHours: 10,
      weekendActivity: 5,
      
      // Geographic risks
      highRiskCountry: 30,
      locationMismatch: 20,
      frequentLocationChanges: 15,
      
      // Application data risks
      inconsistentData: 25,
      duplicateData: 30,
      syntheticIdentity: 40,
      
      // Technical risks
      automatedBehavior: 35,
      scriptedInteraction: 30,
      headlessBrowser: 25
    };

    this.riskThresholds = {
      low: 30,
      medium: 60,
      high: 85
    };

    // High-risk countries (example list)
    this.highRiskCountries = ['AF', 'IQ', 'LY', 'SO', 'SY', 'YE'];
    
    // Known VPN/Proxy IP ranges (simplified)
    this.suspiciousIPRanges = [
      '10.0.0.0/8',
      '172.16.0.0/12',
      '192.168.0.0/16'
    ];
  }

  /**
   * Perform comprehensive fraud analysis
   */
  async analyzeFraud(applicationId, requestData, applicationData) {
    const supabase = getSupabase();
    
    try {
      // Create fraud analysis record
      const analysisId = crypto.randomUUID();
      const { data: analysis, error } = await supabase
        .from('fraud_analyses')
        .insert({
          id: analysisId,
          application_id: applicationId,
          status: 'initiated',
          request_data: requestData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Perform various fraud checks
      const deviceFingerprint = this.generateDeviceFingerprint(requestData);
      const geoAnalysis = await this.analyzeGeolocation(requestData.ip);
      const behavioralAnalysis = await this.analyzeBehavior(applicationId, requestData);
      const dataConsistencyAnalysis = this.analyzeDataConsistency(applicationData);
      const duplicateAnalysis = await this.checkDuplicates(applicationData);
      const automationAnalysis = this.detectAutomation(requestData);

      // Calculate fraud score
      const fraudScore = this.calculateFraudScore({
        deviceFingerprint,
        geoAnalysis,
        behavioralAnalysis,
        dataConsistencyAnalysis,
        duplicateAnalysis,
        automationAnalysis
      });

      const riskLevel = this.determineRiskLevel(fraudScore);
      const recommendations = this.generateRecommendations(riskLevel, {
        deviceFingerprint,
        geoAnalysis,
        behavioralAnalysis,
        dataConsistencyAnalysis,
        duplicateAnalysis,
        automationAnalysis
      });

      // Update analysis record
      await supabase
        .from('fraud_analyses')
        .update({
          status: 'completed',
          device_fingerprint: deviceFingerprint,
          fraud_score: fraudScore,
          risk_level: riskLevel,
          geo_analysis: geoAnalysis,
          behavioral_analysis: behavioralAnalysis,
          data_consistency_analysis: dataConsistencyAnalysis,
          duplicate_analysis: duplicateAnalysis,
          automation_analysis: automationAnalysis,
          recommendations: recommendations,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', analysisId);

      // Update application with fraud results
      await this.updateApplicationWithResults(applicationId, {
        fraudScore,
        riskLevel,
        analysisId,
        deviceFingerprint: deviceFingerprint.fingerprint
      });

      return {
        analysisId,
        fraudScore,
        riskLevel,
        deviceFingerprint: deviceFingerprint.fingerprint,
        recommendations,
        details: {
          geoAnalysis,
          behavioralAnalysis,
          dataConsistencyAnalysis,
          duplicateAnalysis,
          automationAnalysis
        }
      };

    } catch (error) {
      console.error('Fraud analysis failed:', error);
      throw new AppError('Fraud analysis failed', 500, 'FRAUD_ANALYSIS_FAILED');
    }
  }

  /**
   * Generate device fingerprint
   */
  generateDeviceFingerprint(requestData) {
    const components = {
      userAgent: requestData.userAgent || '',
      acceptLanguage: requestData.acceptLanguage || '',
      acceptEncoding: requestData.acceptEncoding || '',
      ip: requestData.ip || '',
      screenResolution: requestData.screenResolution || '',
      timezone: requestData.timezone || '',
      platform: requestData.platform || '',
      cookiesEnabled: requestData.cookiesEnabled || false,
      doNotTrack: requestData.doNotTrack || false,
      plugins: requestData.plugins || [],
      fonts: requestData.fonts || [],
      canvas: requestData.canvas || '',
      webgl: requestData.webgl || ''
    };

    // Create fingerprint hash
    const fingerprintString = JSON.stringify(components);
    const fingerprint = crypto.createHash('sha256').update(fingerprintString).digest('hex');

    // Analyze user agent
    const agent = mockUseragent.parse(requestData.userAgent || '');
    const isHeadless = this.detectHeadlessBrowser(requestData.userAgent || '');
    const isSuspiciousUA = this.detectSuspiciousUserAgent(requestData.userAgent || '');

    return {
      fingerprint,
      components,
      browser: {
        name: agent.family,
        version: agent.toVersion(),
        os: agent.os.toString()
      },
      risks: {
        isHeadless,
        isSuspiciousUA,
        hasUnusualPlugins: this.hasUnusualPlugins(components.plugins),
        hasUnusualFonts: this.hasUnusualFonts(components.fonts)
      }
    };
  }

  /**
   * Analyze geolocation data
   */
  async analyzeGeolocation(ip) {
    const geo = mockGeoip.lookup(ip);
    const supabase = getSupabase();
    
    const analysis = {
      ip,
      country: geo?.country || 'Unknown',
      region: geo?.region || 'Unknown',
      city: geo?.city || 'Unknown',
      timezone: geo?.timezone || 'Unknown',
      coordinates: geo ? [geo.ll[0], geo.ll[1]] : null,
      risks: {
        isHighRiskCountry: this.highRiskCountries.includes(geo?.country),
        isVPN: await this.detectVPN(ip),
        isProxy: this.detectProxy(ip),
        isTor: await this.detectTor(ip)
      }
    };

    // Check for location consistency with previous applications
    try {
      const { data: recentApplications } = await supabase
        .from('fraud_analyses')
        .select('geo_analysis')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .limit(10);

      if (recentApplications && recentApplications.length > 0) {
        const locations = recentApplications
          .map(app => app.geo_analysis)
          .filter(geo => geo && geo.country);
        
        analysis.risks.hasLocationInconsistency = this.checkLocationConsistency(
          analysis,
          locations
        );
      }
    } catch (error) {
      console.error('Error checking location consistency:', error);
    }

    return analysis;
  }

  /**
   * Analyze behavioral patterns
   */
  async analyzeBehavior(applicationId, requestData) {
    const supabase = getSupabase();
    const now = new Date();
    
    const analysis = {
      timestamp: now.toISOString(),
      hour: now.getHours(),
      dayOfWeek: now.getDay(),
      formFillTime: requestData.formFillTime || 0,
      mouseMovements: requestData.mouseMovements || 0,
      keystrokes: requestData.keystrokes || 0,
      scrollEvents: requestData.scrollEvents || 0,
      risks: {}
    };

    // Check for rapid form filling
    analysis.risks.rapidFormFilling = analysis.formFillTime < 30000; // Less than 30 seconds

    // Check for unusual hours (late night/early morning)
    analysis.risks.unusualHours = analysis.hour < 6 || analysis.hour > 23;

    // Check for weekend activity
    analysis.risks.weekendActivity = analysis.dayOfWeek === 0 || analysis.dayOfWeek === 6;

    // Check for multiple applications from same source
    try {
      const { data: recentApplications, error } = await supabase
        .from('fraud_analyses')
        .select('id')
        .eq('request_data->ip', requestData.ip)
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      if (!error && recentApplications) {
        analysis.risks.multipleApplications = recentApplications.length > 3;
        analysis.applicationCount = recentApplications.length;
      }
    } catch (error) {
      console.error('Error checking multiple applications:', error);
    }

    // Check for bot-like behavior
    analysis.risks.botLikeBehavior = (
      analysis.mouseMovements < 10 ||
      analysis.keystrokes < 50 ||
      analysis.scrollEvents < 5
    );

    return analysis;
  }

  /**
   * Analyze data consistency
   */
  analyzeDataConsistency(applicationData) {
    const analysis = {
      inconsistencies: [],
      score: 0,
      risks: {}
    };

    // Check name consistency
    if (applicationData.firstName && applicationData.lastName && applicationData.fullName) {
      const expectedFullName = `${applicationData.firstName} ${applicationData.lastName}`.toLowerCase();
      const actualFullName = applicationData.fullName.toLowerCase();
      if (expectedFullName !== actualFullName) {
        analysis.inconsistencies.push('name_mismatch');
      }
    }

    // Check age consistency with date of birth
    if (applicationData.age && applicationData.dateOfBirth) {
      const birthYear = new Date(applicationData.dateOfBirth).getFullYear();
      const currentYear = new Date().getFullYear();
      const calculatedAge = currentYear - birthYear;
      if (Math.abs(calculatedAge - applicationData.age) > 1) {
        analysis.inconsistencies.push('age_dob_mismatch');
      }
    }

    // Check email domain consistency
    if (applicationData.email) {
      const domain = applicationData.email.split('@')[1];
      if (this.isSuspiciousEmailDomain(domain)) {
        analysis.inconsistencies.push('suspicious_email_domain');
      }
    }

    // Check phone number format
    if (applicationData.phone) {
      if (!this.isValidPhoneFormat(applicationData.phone)) {
        analysis.inconsistencies.push('invalid_phone_format');
      }
    }

    // Check for synthetic identity patterns
    analysis.risks.syntheticIdentity = this.detectSyntheticIdentity(applicationData);
    analysis.risks.inconsistentData = analysis.inconsistencies.length > 0;
    analysis.score = analysis.inconsistencies.length * 10;

    return analysis;
  }

  /**
   * Check for duplicate applications
   */
  async checkDuplicates(applicationData) {
    const supabase = getSupabase();
    const analysis = {
      duplicates: [],
      score: 0,
      risks: {}
    };

    try {
      // Check for duplicate emails
      if (applicationData.email) {
        const { data: emailDuplicates } = await supabase
          .from('applications')
          .select('id, created_at')
          .eq('email', applicationData.email)
          .neq('status', 'rejected');

        if (emailDuplicates && emailDuplicates.length > 0) {
          analysis.duplicates.push({
            type: 'email',
            count: emailDuplicates.length,
            applications: emailDuplicates
          });
        }
      }

      // Check for duplicate phone numbers
      if (applicationData.phone) {
        const { data: phoneDuplicates } = await supabase
          .from('applications')
          .select('id, created_at')
          .eq('phone', applicationData.phone)
          .neq('status', 'rejected');

        if (phoneDuplicates && phoneDuplicates.length > 0) {
          analysis.duplicates.push({
            type: 'phone',
            count: phoneDuplicates.length,
            applications: phoneDuplicates
          });
        }
      }

      // Check for duplicate ID numbers
      if (applicationData.idNumber) {
        const { data: idDuplicates } = await supabase
          .from('applications')
          .select('id, created_at')
          .eq('id_number', applicationData.idNumber)
          .neq('status', 'rejected');

        if (idDuplicates && idDuplicates.length > 0) {
          analysis.duplicates.push({
            type: 'id_number',
            count: idDuplicates.length,
            applications: idDuplicates
          });
        }
      }

      analysis.risks.hasDuplicates = analysis.duplicates.length > 0;
      analysis.score = analysis.duplicates.reduce((sum, dup) => sum + (dup.count * 15), 0);

    } catch (error) {
      console.error('Error checking duplicates:', error);
    }

    return analysis;
  }

  /**
   * Detect automation and bot behavior
   */
  detectAutomation(requestData) {
    const analysis = {
      indicators: [],
      score: 0,
      risks: {}
    };

    // Check for headless browser
    if (this.detectHeadlessBrowser(requestData.userAgent || '')) {
      analysis.indicators.push('headless_browser');
    }

    // Check for automation tools
    if (this.detectAutomationTools(requestData.userAgent || '')) {
      analysis.indicators.push('automation_tools');
    }

    // Check for missing browser features
    if (!requestData.plugins || requestData.plugins.length === 0) {
      analysis.indicators.push('no_plugins');
    }

    if (!requestData.fonts || requestData.fonts.length < 10) {
      analysis.indicators.push('limited_fonts');
    }

    // Check for scripted behavior patterns
    if (requestData.mouseMovements === 0 && requestData.keystrokes > 0) {
      analysis.indicators.push('no_mouse_movement');
    }

    if (requestData.formFillTime && requestData.formFillTime < 5000) {
      analysis.indicators.push('extremely_fast_filling');
    }

    analysis.risks.isAutomated = analysis.indicators.length >= 2;
    analysis.risks.isScripted = analysis.indicators.includes('extremely_fast_filling') && 
                               analysis.indicators.includes('no_mouse_movement');
    analysis.score = analysis.indicators.length * 12;

    return analysis;
  }

  /**
   * Calculate overall fraud score
   */
  calculateFraudScore(analyses) {
    let score = 0;

    // Device fingerprint risks
    if (analyses.deviceFingerprint.risks.isHeadless) {
      score += this.riskFactors.headlessBrowser;
    }
    if (analyses.deviceFingerprint.risks.isSuspiciousUA) {
      score += this.riskFactors.suspiciousUserAgent;
    }

    // Geographic risks
    if (analyses.geoAnalysis.risks.isHighRiskCountry) {
      score += this.riskFactors.highRiskCountry;
    }
    if (analyses.geoAnalysis.risks.isVPN) {
      score += this.riskFactors.vpnDetected;
    }
    if (analyses.geoAnalysis.risks.isProxy) {
      score += this.riskFactors.proxyDetected;
    }
    if (analyses.geoAnalysis.risks.isTor) {
      score += this.riskFactors.torDetected;
    }
    if (analyses.geoAnalysis.risks.hasLocationInconsistency) {
      score += this.riskFactors.locationMismatch;
    }

    // Behavioral risks
    if (analyses.behavioralAnalysis.risks.rapidFormFilling) {
      score += this.riskFactors.rapidFormFilling;
    }
    if (analyses.behavioralAnalysis.risks.multipleApplications) {
      score += this.riskFactors.multipleApplications;
    }
    if (analyses.behavioralAnalysis.risks.unusualHours) {
      score += this.riskFactors.unusualHours;
    }
    if (analyses.behavioralAnalysis.risks.weekendActivity) {
      score += this.riskFactors.weekendActivity;
    }

    // Data consistency risks
    if (analyses.dataConsistencyAnalysis.risks.inconsistentData) {
      score += this.riskFactors.inconsistentData;
    }
    if (analyses.dataConsistencyAnalysis.risks.syntheticIdentity) {
      score += this.riskFactors.syntheticIdentity;
    }

    // Duplicate risks
    if (analyses.duplicateAnalysis.risks.hasDuplicates) {
      score += this.riskFactors.duplicateData;
    }

    // Automation risks
    if (analyses.automationAnalysis.risks.isAutomated) {
      score += this.riskFactors.automatedBehavior;
    }
    if (analyses.automationAnalysis.risks.isScripted) {
      score += this.riskFactors.scriptedInteraction;
    }

    return Math.min(Math.round(score), 100);
  }

  /**
   * Determine risk level based on score
   */
  determineRiskLevel(fraudScore) {
    if (fraudScore >= this.riskThresholds.high) return 'high';
    if (fraudScore >= this.riskThresholds.medium) return 'medium';
    return 'low';
  }

  /**
   * Generate recommendations based on fraud analysis
   */
  generateRecommendations(riskLevel, analyses) {
    const recommendations = [];

    switch (riskLevel) {
      case 'high':
        recommendations.push('REJECT_APPLICATION');
        recommendations.push('FLAG_FOR_INVESTIGATION');
        recommendations.push('BLOCK_IP_ADDRESS');
        break;
      case 'medium':
        recommendations.push('MANUAL_REVIEW_REQUIRED');
        recommendations.push('ADDITIONAL_VERIFICATION');
        recommendations.push('ENHANCED_MONITORING');
        break;
      case 'low':
        recommendations.push('PROCEED_WITH_MONITORING');
        recommendations.push('STANDARD_PROCESSING');
        break;
    }

    // Specific recommendations based on risk factors
    if (analyses.automationAnalysis.risks.isAutomated) {
      recommendations.push('IMPLEMENT_CAPTCHA');
    }

    if (analyses.duplicateAnalysis.risks.hasDuplicates) {
      recommendations.push('VERIFY_IDENTITY_DOCUMENTS');
    }

    if (analyses.geoAnalysis.risks.isVPN || analyses.geoAnalysis.risks.isProxy) {
      recommendations.push('REQUEST_ALTERNATIVE_VERIFICATION');
    }

    if (analyses.dataConsistencyAnalysis.risks.syntheticIdentity) {
      recommendations.push('DEEP_IDENTITY_VERIFICATION');
    }

    return [...new Set(recommendations)]; // Remove duplicates
  }

  /**
   * Helper methods for detection
   */
  detectHeadlessBrowser(userAgent) {
    const headlessIndicators = [
      'headless',
      'phantomjs',
      'selenium',
      'webdriver',
      'chrome-lighthouse'
    ];
    return headlessIndicators.some(indicator => 
      userAgent.toLowerCase().includes(indicator)
    );
  }

  detectSuspiciousUserAgent(userAgent) {
    return (
      !userAgent ||
      userAgent.length < 50 ||
      !userAgent.includes('Mozilla') ||
      userAgent.includes('bot') ||
      userAgent.includes('crawler')
    );
  }

  detectAutomationTools(userAgent) {
    const automationTools = [
      'selenium',
      'webdriver',
      'puppeteer',
      'playwright',
      'cypress'
    ];
    return automationTools.some(tool => 
      userAgent.toLowerCase().includes(tool)
    );
  }

  hasUnusualPlugins(plugins) {
    if (!plugins || plugins.length === 0) return true;
    
    const suspiciousPlugins = [
      'selenium',
      'webdriver',
      'automation'
    ];
    
    return plugins.some(plugin => 
      suspiciousPlugins.some(suspicious => 
        plugin.toLowerCase().includes(suspicious)
      )
    );
  }

  hasUnusualFonts(fonts) {
    return !fonts || fonts.length < 10 || fonts.length > 200;
  }

  async detectVPN(ip) {
    // Simplified VPN detection - in production, use a proper VPN detection service
    try {
      // This would typically call a VPN detection API
      return false; // Placeholder
    } catch (error) {
      return false;
    }
  }

  detectProxy(ip) {
    // Simplified proxy detection
    return this.suspiciousIPRanges.some(range => {
      // Simple range check - in production, use proper CIDR matching
      return ip.startsWith(range.split('/')[0].split('.').slice(0, 2).join('.'));
    });
  }

  async detectTor(ip) {
    // Simplified Tor detection - in production, check against Tor exit node lists
    return false; // Placeholder
  }

  checkLocationConsistency(currentLocation, previousLocations) {
    if (previousLocations.length === 0) return false;
    
    const uniqueCountries = new Set(
      previousLocations.map(loc => loc.country).filter(Boolean)
    );
    
    // Flag if user has been in more than 3 countries in the last 30 days
    return uniqueCountries.size > 3;
  }

  isSuspiciousEmailDomain(domain) {
    const suspiciousDomains = [
      '10minutemail.com',
      'tempmail.org',
      'guerrillamail.com',
      'mailinator.com'
    ];
    return suspiciousDomains.includes(domain.toLowerCase());
  }

  isValidPhoneFormat(phone) {
    // Basic phone validation - adjust for your region
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
  }

  detectSyntheticIdentity(applicationData) {
    let indicators = 0;
    
    // Check for common synthetic identity patterns
    if (applicationData.email && applicationData.email.includes(applicationData.firstName)) {
      indicators++;
    }
    
    if (applicationData.phone && applicationData.phone.includes('555')) {
      indicators++;
    }
    
    // Check for sequential or pattern-based data
    if (applicationData.idNumber && /^(\d)\1+$/.test(applicationData.idNumber)) {
      indicators++;
    }
    
    return indicators >= 2;
  }

  /**
   * Update application with fraud results
   */
  async updateApplicationWithResults(applicationId, results) {
    const supabase = getSupabase();
    
    try {
      await supabase
        .from('applications')
        .update({
          fraud_score: results.fraudScore,
          fraud_risk_level: results.riskLevel,
          fraud_analysis_id: results.analysisId,
          device_fingerprint: results.deviceFingerprint,
          fraud_analysis_completed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      // Trigger workflow if high risk
      if (results.riskLevel === 'high') {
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
      }
    } catch (error) {
      console.error('Failed to update application with fraud results:', error);
    }
  }

  /**
   * Get fraud analysis results
   */
  async getFraudAnalysis(analysisId) {
    const supabase = getSupabase();
    
    const { data: analysis, error } = await supabase
      .from('fraud_analyses')
      .select('*')
      .eq('id', analysisId)
      .single();

    if (error || !analysis) {
      throw new AppError('Fraud analysis not found', 404, 'ANALYSIS_NOT_FOUND');
    }

    return analysis;
  }
}

module.exports = new FraudDetectionService();