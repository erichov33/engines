const crypto = require('crypto');
const { supabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * Government Database Integration Service
 * Handles verification against government databases and official registries
 */
class GovernmentDbService {
  constructor() {
    this.databases = {
      // US Databases
      ssn_verification: {
        name: 'SSN Verification',
        country: 'US',
        type: 'identity',
        provider: 'Experian',
        capabilities: ['ssn_validation', 'death_check', 'address_history']
      },
      dmv_records: {
        name: 'DMV Records',
        country: 'US',
        type: 'license',
        provider: 'State DMV',
        capabilities: ['license_validation', 'photo_verification', 'status_check']
      },
      // UK Databases
      hmrc_verification: {
        name: 'HMRC Verification',
        country: 'GB',
        type: 'tax',
        provider: 'HMRC',
        capabilities: ['nino_validation', 'employment_check', 'tax_status']
      },
      dvla_records: {
        name: 'DVLA Records',
        country: 'GB',
        type: 'license',
        provider: 'DVLA',
        capabilities: ['license_validation', 'vehicle_check', 'endorsements']
      },
      // EU Databases
      eu_sanctions: {
        name: 'EU Sanctions Database',
        country: 'EU',
        type: 'sanctions',
        provider: 'European Commission',
        capabilities: ['sanctions_check', 'pep_screening', 'asset_freeze']
      },
      // International
      interpol_database: {
        name: 'INTERPOL Database',
        country: 'INTL',
        type: 'criminal',
        provider: 'INTERPOL',
        capabilities: ['wanted_persons', 'stolen_documents', 'criminal_records']
      },
      ofac_sanctions: {
        name: 'OFAC Sanctions',
        country: 'US',
        type: 'sanctions',
        provider: 'US Treasury',
        capabilities: ['sdn_list', 'consolidated_list', 'sectoral_sanctions']
      }
    };
  }

  /**
   * Initiate government database verification
   */
  async initiateVerification(applicationId, customerData, documentData, options = {}) {
    try {
      const verificationId = crypto.randomUUID();
      const country = customerData.country || options.country;
      
      if (!country) {
        throw new AppError('Country is required for government database verification', 400);
      }

      // Determine applicable databases based on country and document type
      const applicableDatabases = this._getApplicableDatabases(country, documentData.type);
      
      if (applicableDatabases.length === 0) {
        throw new AppError(`No government databases available for country: ${country}`, 400);
      }

      // Create verification record
      const verification = {
        id: verificationId,
        application_id: applicationId,
        customer_data: customerData,
        document_data: documentData,
        country: country,
        databases: applicableDatabases.map(db => db.name),
        status: 'initiated',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        metadata: {
          verification_types: options.verificationTypes || ['identity', 'sanctions'],
          priority: options.priority || 'normal'
        }
      };

      // Store verification in database
      const { data, error } = await supabase
        .from('government_verifications')
        .insert([verification])
        .select()
        .single();

      if (error) {
        throw new AppError('Failed to create government verification', 500);
      }

      // Start verification process
      const results = await this._performVerifications(verificationId, applicableDatabases, customerData, documentData);

      return {
        verificationId,
        status: 'processing',
        databases: applicableDatabases.map(db => db.name),
        estimatedCompletionTime: this._calculateEstimatedTime(applicableDatabases),
        results
      };
    } catch (error) {
      console.error('Error initiating government verification:', error);
      throw error;
    }
  }

  /**
   * Verify SSN (US)
   */
  async verifySSN(ssn, personalData) {
    try {
      // Simulate SSN verification
      const isValid = this._validateSSNFormat(ssn);
      const deathCheck = Math.random() > 0.98; // 2% chance of death record
      const addressMatch = Math.random() > 0.2; // 80% address match rate
      
      const result = {
        ssn: ssn.replace(/.(?=.{4})/g, '*'), // Mask SSN
        isValid,
        isDeceased: deathCheck,
        addressMatch,
        issuedState: this._getSSNIssuedState(ssn),
        verificationScore: isValid && !deathCheck && addressMatch ? 0.95 : 0.3,
        lastVerified: new Date().toISOString()
      };

      return {
        database: 'ssn_verification',
        status: isValid && !deathCheck ? 'verified' : 'failed',
        result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error verifying SSN:', error);
      throw error;
    }
  }

  /**
   * Verify driving license
   */
  async verifyDrivingLicense(licenseNumber, state, personalData) {
    try {
      // Simulate license verification
      const isValid = licenseNumber && licenseNumber.length >= 6;
      const isActive = Math.random() > 0.1; // 90% active rate
      const photoMatch = Math.random() > 0.15; // 85% photo match rate
      
      const result = {
        licenseNumber: licenseNumber.replace(/.(?=.{3})/g, '*'),
        state,
        isValid,
        isActive,
        photoMatch,
        expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 3).toISOString(), // 3 years from now
        restrictions: Math.random() > 0.8 ? ['CORRECTIVE_LENSES'] : [],
        verificationScore: isValid && isActive && photoMatch ? 0.92 : 0.25
      };

      return {
        database: 'dmv_records',
        status: isValid && isActive ? 'verified' : 'failed',
        result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error verifying driving license:', error);
      throw error;
    }
  }

  /**
   * Check sanctions databases
   */
  async checkSanctions(personalData, options = {}) {
    try {
      const databases = ['ofac_sanctions', 'eu_sanctions', 'interpol_database'];
      const results = [];

      for (const dbName of databases) {
        const db = this.databases[dbName];
        if (!db) continue;

        // Simulate sanctions check
        const isMatch = Math.random() < 0.02; // 2% match rate (very low for legitimate customers)
        const confidence = isMatch ? 0.8 + Math.random() * 0.19 : 0.1 + Math.random() * 0.3;
        
        const result = {
          database: dbName,
          provider: db.provider,
          isMatch,
          confidence,
          matchDetails: isMatch ? {
            listType: 'SDN', // Specially Designated Nationals
            program: 'TERRORISM',
            addedDate: '2020-01-15',
            remarks: 'Simulated match for testing'
          } : null,
          lastUpdated: new Date().toISOString()
        };

        results.push({
          database: dbName,
          status: isMatch ? 'match_found' : 'clear',
          result,
          timestamp: new Date().toISOString()
        });
      }

      return results;
    } catch (error) {
      console.error('Error checking sanctions:', error);
      throw error;
    }
  }

  /**
   * Verify National Insurance Number (UK)
   */
  async verifyNINO(nino, personalData) {
    try {
      // Simulate NINO verification
      const isValid = this._validateNINOFormat(nino);
      const isActive = Math.random() > 0.05; // 95% active rate
      const employmentMatch = Math.random() > 0.3; // 70% employment match
      
      const result = {
        nino: nino.replace(/.(?=.{2})/g, '*'),
        isValid,
        isActive,
        employmentMatch,
        taxYear: '2023-24',
        verificationScore: isValid && isActive ? 0.9 : 0.2
      };

      return {
        database: 'hmrc_verification',
        status: isValid && isActive ? 'verified' : 'failed',
        result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error verifying NINO:', error);
      throw error;
    }
  }

  /**
   * Get verification status
   */
  async getVerificationStatus(verificationId) {
    try {
      const { data: verification, error } = await supabase
        .from('government_verifications')
        .select('*')
        .eq('id', verificationId)
        .single();

      if (error || !verification) {
        throw new AppError('Government verification not found', 404);
      }

      return {
        verificationId: verification.id,
        status: verification.status,
        country: verification.country,
        databases: verification.databases,
        results: verification.results || {},
        overallScore: verification.overall_score,
        recommendation: verification.recommendation,
        createdAt: verification.created_at,
        updatedAt: verification.updated_at,
        completedAt: verification.completed_at
      };
    } catch (error) {
      console.error('Error getting verification status:', error);
      throw error;
    }
  }

  /**
   * Get applicable databases for country and document type
   */
  _getApplicableDatabases(country, documentType) {
    const databases = [];
    
    for (const [key, db] of Object.entries(this.databases)) {
      if (db.country === country || db.country === 'INTL') {
        if (documentType === 'passport' || documentType === 'national_id') {
          if (db.type === 'identity' || db.type === 'sanctions') {
            databases.push({ ...db, key });
          }
        } else if (documentType === 'driving_license') {
          if (db.type === 'license' || db.type === 'sanctions') {
            databases.push({ ...db, key });
          }
        } else if (db.type === 'sanctions') {
          databases.push({ ...db, key });
        }
      }
    }
    
    return databases;
  }

  /**
   * Perform verifications against applicable databases
   */
  async _performVerifications(verificationId, databases, customerData, documentData) {
    const results = {};
    
    for (const db of databases) {
      try {
        let result;
        
        switch (db.key) {
          case 'ssn_verification':
            if (customerData.ssn) {
              result = await this.verifySSN(customerData.ssn, customerData);
            }
            break;
          case 'dmv_records':
            if (documentData.type === 'driving_license') {
              result = await this.verifyDrivingLicense(
                documentData.number,
                customerData.state,
                customerData
              );
            }
            break;
          case 'hmrc_verification':
            if (customerData.nino) {
              result = await this.verifyNINO(customerData.nino, customerData);
            }
            break;
          case 'ofac_sanctions':
          case 'eu_sanctions':
          case 'interpol_database':
            const sanctionsResults = await this.checkSanctions(customerData);
            result = sanctionsResults.find(r => r.database === db.key);
            break;
        }
        
        if (result) {
          results[db.key] = result;
        }
      } catch (error) {
        console.error(`Error verifying against ${db.key}:`, error);
        results[db.key] = {
          database: db.key,
          status: 'error',
          error: error.message,
          timestamp: new Date().toISOString()
        };
      }
    }
    
    // Update verification with results
    await this._updateVerificationResults(verificationId, results);
    
    return results;
  }

  /**
   * Update verification results
   */
  async _updateVerificationResults(verificationId, results) {
    const overallScore = this._calculateOverallScore(results);
    const recommendation = this._generateRecommendation(overallScore, results);
    const status = this._determineStatus(results);

    const { error } = await supabase
      .from('government_verifications')
      .update({
        results,
        overall_score: overallScore,
        recommendation,
        status,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', verificationId);

    if (error) {
      throw new AppError('Failed to update verification results', 500);
    }
  }

  /**
   * Calculate overall verification score
   */
  _calculateOverallScore(results) {
    const scores = [];
    const weights = {
      identity: 0.4,
      sanctions: 0.3,
      license: 0.2,
      tax: 0.1
    };

    for (const [dbKey, result] of Object.entries(results)) {
      const db = this.databases[dbKey];
      if (db && result.result && result.result.verificationScore !== undefined) {
        const weight = weights[db.type] || 0.1;
        scores.push(result.result.verificationScore * weight);
      }
    }

    return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) : 0;
  }

  /**
   * Generate recommendation
   */
  _generateRecommendation(overallScore, results) {
    // Check for sanctions matches
    const sanctionsMatch = Object.values(results).some(r => 
      r.status === 'match_found' && r.database.includes('sanctions')
    );

    if (sanctionsMatch) {
      return {
        decision: 'reject',
        confidence: 'high',
        reason: 'Customer found on sanctions list'
      };
    }

    if (overallScore >= 0.8) {
      return {
        decision: 'approve',
        confidence: 'high',
        reason: 'All government database verifications passed'
      };
    } else if (overallScore >= 0.6) {
      return {
        decision: 'approve',
        confidence: 'medium',
        reason: 'Most government database verifications passed'
      };
    } else if (overallScore >= 0.4) {
      return {
        decision: 'review',
        confidence: 'low',
        reason: 'Some government database verifications failed'
      };
    } else {
      return {
        decision: 'reject',
        confidence: 'high',
        reason: 'Multiple government database verifications failed'
      };
    }
  }

  /**
   * Determine verification status
   */
  _determineStatus(results) {
    const hasErrors = Object.values(results).some(r => r.status === 'error');
    if (hasErrors) return 'error';
    
    const allCompleted = Object.values(results).every(r => 
      ['verified', 'failed', 'clear', 'match_found'].includes(r.status)
    );
    
    return allCompleted ? 'completed' : 'processing';
  }

  /**
   * Calculate estimated completion time
   */
  _calculateEstimatedTime(databases) {
    const baseTime = 30; // 30 seconds base
    const timePerDb = 15; // 15 seconds per database
    const totalSeconds = baseTime + (databases.length * timePerDb);
    
    return new Date(Date.now() + totalSeconds * 1000).toISOString();
  }

  /**
   * Validate SSN format
   */
  _validateSSNFormat(ssn) {
    const ssnRegex = /^\d{3}-?\d{2}-?\d{4}$/;
    return ssnRegex.test(ssn);
  }

  /**
   * Get SSN issued state
   */
  _getSSNIssuedState(ssn) {
    const areaNumber = parseInt(ssn.substring(0, 3));
    
    if (areaNumber >= 1 && areaNumber <= 3) return 'NH';
    if (areaNumber >= 4 && areaNumber <= 7) return 'ME';
    if (areaNumber >= 8 && areaNumber <= 9) return 'VT';
    if (areaNumber >= 10 && areaNumber <= 34) return 'MA';
    if (areaNumber >= 35 && areaNumber <= 39) return 'RI';
    if (areaNumber >= 40 && areaNumber <= 49) return 'CT';
    if (areaNumber >= 50 && areaNumber <= 134) return 'NY';
    if (areaNumber >= 135 && areaNumber <= 158) return 'NJ';
    if (areaNumber >= 159 && areaNumber <= 211) return 'PA';
    // Add more state mappings as needed
    return 'UNKNOWN';
  }

  /**
   * Validate NINO format (UK)
   */
  _validateNINOFormat(nino) {
    const ninoRegex = /^[A-CEGHJ-PR-TW-Z]{1}[A-CEGHJ-NPR-TW-Z]{1}[0-9]{6}[A-D]{1}$/i;
    return ninoRegex.test(nino.replace(/\s/g, ''));
  }
}

module.exports = new GovernmentDbService();