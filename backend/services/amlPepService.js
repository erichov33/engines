const axios = require('axios');
const crypto = require('crypto');
const { getSupabase } = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

/**
 * AML/PEP Screening Service
 * Integrates with compliance databases for Anti-Money Laundering and Politically Exposed Persons screening
 */
class AMLPEPService {
  constructor() {
    this.providers = {
      dowJones: {
        apiUrl: process.env.DOW_JONES_API_URL || 'https://api.dowjones.com/alpha/extractions/documents',
        apiKey: process.env.DOW_JONES_API_KEY,
        enabled: process.env.DOW_JONES_ENABLED === 'true'
      },
      worldCheck: {
        apiUrl: process.env.WORLD_CHECK_API_URL || 'https://api-worldcheck.refinitiv.com/v2',
        apiKey: process.env.WORLD_CHECK_API_KEY,
        enabled: process.env.WORLD_CHECK_ENABLED === 'true'
      },
      complyAdvantage: {
        apiUrl: process.env.COMPLY_ADVANTAGE_API_URL || 'https://api.complyadvantage.com',
        apiKey: process.env.COMPLY_ADVANTAGE_API_KEY,
        enabled: process.env.COMPLY_ADVANTAGE_ENABLED === 'true'
      }
    };

    // Risk scoring thresholds
    this.riskThresholds = {
      low: 30,
      medium: 70,
      high: 90
    };
  }

  /**
   * Perform comprehensive AML/PEP screening
   */
  async performScreening(applicationId, customerData, options = {}) {
    const supabase = getSupabase();
    
    try {
      // Create screening record
      const screeningId = crypto.randomUUID();
      const { data: screening, error } = await supabase
        .from('aml_pep_screenings')
        .insert({
          id: screeningId,
          application_id: applicationId,
          status: 'initiated',
          customer_data: customerData,
          screening_type: options.type || 'full',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Perform screening with available providers
      const results = await Promise.allSettled([
        this.screenWithDowJones(customerData),
        this.screenWithWorldCheck(customerData),
        this.screenWithComplyAdvantage(customerData)
      ]);

      // Aggregate results
      const aggregatedResult = this.aggregateScreeningResults(results);
      
      // Calculate risk score
      const riskScore = this.calculateRiskScore(aggregatedResult);
      const riskLevel = this.determineRiskLevel(riskScore);

      // Update screening record
      await supabase
        .from('aml_pep_screenings')
        .update({
          status: 'completed',
          risk_score: riskScore,
          risk_level: riskLevel,
          screening_results: aggregatedResult,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', screeningId);

      // Update application with screening results
      await this.updateApplicationWithResults(applicationId, {
        riskScore,
        riskLevel,
        screeningId,
        hasMatches: aggregatedResult.totalMatches > 0
      });

      return {
        screeningId,
        riskScore,
        riskLevel,
        matches: aggregatedResult.matches,
        totalMatches: aggregatedResult.totalMatches,
        recommendations: this.generateRecommendations(riskLevel, aggregatedResult)
      };

    } catch (error) {
      console.error('AML/PEP screening failed:', error);
      throw new AppError('AML/PEP screening failed', 500, 'SCREENING_FAILED');
    }
  }

  /**
   * Screen with Dow Jones Risk Center
   */
  async screenWithDowJones(customerData) {
    if (!this.providers.dowJones.enabled) {
      return { provider: 'dowJones', status: 'disabled', matches: [] };
    }

    try {
      const searchQuery = {
        query: {
          where: {
            and: [
              {
                field: 'person_name',
                value: customerData.name
              },
              {
                field: 'person_country',
                value: customerData.country || 'KE'
              }
            ]
          }
        },
        include: [
          'person_name',
          'person_country',
          'person_date_of_birth',
          'sanctions_references',
          'pep_classification'
        ]
      };

      const response = await axios.post(
        this.providers.dowJones.apiUrl,
        searchQuery,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.dowJones.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const matches = response.data.data?.attributes?.extractions || [];
      
      return {
        provider: 'dowJones',
        status: 'completed',
        matches: matches.map(match => ({
          name: match.person_name,
          country: match.person_country,
          dateOfBirth: match.person_date_of_birth,
          matchScore: match.match_score || 0,
          categories: match.sanctions_references || [],
          isPEP: match.pep_classification === 'PEP',
          source: 'Dow Jones'
        }))
      };
    } catch (error) {
      console.error('Dow Jones screening failed:', error.response?.data || error.message);
      return {
        provider: 'dowJones',
        status: 'error',
        error: error.message,
        matches: []
      };
    }
  }

  /**
   * Screen with World-Check (Refinitiv)
   */
  async screenWithWorldCheck(customerData) {
    if (!this.providers.worldCheck.enabled) {
      return { provider: 'worldCheck', status: 'disabled', matches: [] };
    }

    try {
      // Create case
      const casePayload = {
        entityType: 'INDIVIDUAL',
        providerTypes: ['WATCHLIST'],
        name: customerData.name,
        secondaryFields: [
          {
            typeId: 'SFCT_1', // Country
            value: customerData.country || 'KE'
          }
        ]
      };

      if (customerData.dateOfBirth) {
        casePayload.secondaryFields.push({
          typeId: 'SFCT_2', // Date of Birth
          value: customerData.dateOfBirth
        });
      }

      const caseResponse = await axios.post(
        `${this.providers.worldCheck.apiUrl}/cases/screeningRequest`,
        casePayload,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.worldCheck.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const caseId = caseResponse.data.caseId;

      // Get screening results
      const resultsResponse = await axios.get(
        `${this.providers.worldCheck.apiUrl}/cases/${caseId}/results`,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.worldCheck.apiKey}`
          }
        }
      );

      const matches = resultsResponse.data.results || [];
      
      return {
        provider: 'worldCheck',
        status: 'completed',
        caseId,
        matches: matches.map(match => ({
          name: match.matchedTerm,
          country: match.countryLinks?.[0]?.country?.name,
          matchScore: match.matchStrength || 0,
          categories: match.categories?.map(cat => cat.name) || [],
          isPEP: match.categories?.some(cat => cat.name.includes('PEP')) || false,
          source: 'World-Check'
        }))
      };
    } catch (error) {
      console.error('World-Check screening failed:', error.response?.data || error.message);
      return {
        provider: 'worldCheck',
        status: 'error',
        error: error.message,
        matches: []
      };
    }
  }

  /**
   * Screen with ComplyAdvantage
   */
  async screenWithComplyAdvantage(customerData) {
    if (!this.providers.complyAdvantage.enabled) {
      return { provider: 'complyAdvantage', status: 'disabled', matches: [] };
    }

    try {
      const searchPayload = {
        search_term: customerData.name,
        client_ref: `app_${Date.now()}`,
        search_profile: 'default',
        filters: {
          birth_year: customerData.dateOfBirth ? new Date(customerData.dateOfBirth).getFullYear() : null,
          country_codes: [customerData.country || 'KE']
        }
      };

      const response = await axios.post(
        `${this.providers.complyAdvantage.apiUrl}/searches`,
        searchPayload,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.complyAdvantage.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const searchId = response.data.id;

      // Get search results
      const resultsResponse = await axios.get(
        `${this.providers.complyAdvantage.apiUrl}/searches/${searchId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.complyAdvantage.apiKey}`
          }
        }
      );

      const matches = resultsResponse.data.hits || [];
      
      return {
        provider: 'complyAdvantage',
        status: 'completed',
        searchId,
        matches: matches.map(match => ({
          name: match.match_types?.name?.[0]?.term,
          country: match.country_links?.[0]?.country,
          matchScore: match.score || 0,
          categories: match.types || [],
          isPEP: match.types?.includes('pep') || false,
          source: 'ComplyAdvantage'
        }))
      };
    } catch (error) {
      console.error('ComplyAdvantage screening failed:', error.response?.data || error.message);
      return {
        provider: 'complyAdvantage',
        status: 'error',
        error: error.message,
        matches: []
      };
    }
  }

  /**
   * Aggregate results from multiple providers
   */
  aggregateScreeningResults(results) {
    const aggregated = {
      providers: [],
      matches: [],
      totalMatches: 0,
      highestMatchScore: 0,
      hasErrors: false
    };

    results.forEach(result => {
      if (result.status === 'fulfilled') {
        const providerResult = result.value;
        aggregated.providers.push(providerResult.provider);
        
        if (providerResult.status === 'completed') {
          aggregated.matches.push(...providerResult.matches);
          aggregated.totalMatches += providerResult.matches.length;
          
          // Track highest match score
          providerResult.matches.forEach(match => {
            if (match.matchScore > aggregated.highestMatchScore) {
              aggregated.highestMatchScore = match.matchScore;
            }
          });
        } else if (providerResult.status === 'error') {
          aggregated.hasErrors = true;
        }
      } else {
        aggregated.hasErrors = true;
      }
    });

    // Remove duplicate matches based on name similarity
    aggregated.matches = this.deduplicateMatches(aggregated.matches);
    aggregated.totalMatches = aggregated.matches.length;

    return aggregated;
  }

  /**
   * Remove duplicate matches
   */
  deduplicateMatches(matches) {
    const unique = [];
    const seen = new Set();

    matches.forEach(match => {
      const key = `${match.name?.toLowerCase()}_${match.country?.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(match);
      }
    });

    return unique;
  }

  /**
   * Calculate overall risk score
   */
  calculateRiskScore(aggregatedResult) {
    let riskScore = 0;

    // Base score from number of matches
    riskScore += Math.min(aggregatedResult.totalMatches * 20, 60);

    // Score from highest match confidence
    riskScore += aggregatedResult.highestMatchScore * 0.3;

    // Additional score for PEP matches
    const pepMatches = aggregatedResult.matches.filter(match => match.isPEP);
    riskScore += pepMatches.length * 15;

    // Additional score for sanctions matches
    const sanctionsMatches = aggregatedResult.matches.filter(match => 
      match.categories.some(cat => 
        cat.toLowerCase().includes('sanction') || 
        cat.toLowerCase().includes('embargo')
      )
    );
    riskScore += sanctionsMatches.length * 25;

    // Penalty for errors (incomplete screening)
    if (aggregatedResult.hasErrors) {
      riskScore += 10;
    }

    return Math.min(Math.round(riskScore), 100);
  }

  /**
   * Determine risk level based on score
   */
  determineRiskLevel(riskScore) {
    if (riskScore >= this.riskThresholds.high) return 'high';
    if (riskScore >= this.riskThresholds.medium) return 'medium';
    return 'low';
  }

  /**
   * Generate recommendations based on screening results
   */
  generateRecommendations(riskLevel, aggregatedResult) {
    const recommendations = [];

    switch (riskLevel) {
      case 'high':
        recommendations.push('REJECT_APPLICATION');
        recommendations.push('ESCALATE_TO_COMPLIANCE');
        recommendations.push('DETAILED_MANUAL_REVIEW');
        break;
      case 'medium':
        recommendations.push('ENHANCED_DUE_DILIGENCE');
        recommendations.push('MANUAL_REVIEW_REQUIRED');
        if (aggregatedResult.matches.some(m => m.isPEP)) {
          recommendations.push('PEP_APPROVAL_REQUIRED');
        }
        break;
      case 'low':
        recommendations.push('PROCEED_WITH_CAUTION');
        recommendations.push('STANDARD_MONITORING');
        break;
    }

    // Specific recommendations based on match types
    const sanctionsMatches = aggregatedResult.matches.filter(match => 
      match.categories.some(cat => 
        cat.toLowerCase().includes('sanction') || 
        cat.toLowerCase().includes('embargo')
      )
    );

    if (sanctionsMatches.length > 0) {
      recommendations.push('SANCTIONS_REVIEW_REQUIRED');
    }

    if (aggregatedResult.hasErrors) {
      recommendations.push('RETRY_SCREENING');
    }

    return recommendations;
  }

  /**
   * Update application with screening results
   */
  async updateApplicationWithResults(applicationId, results) {
    const supabase = getSupabase();
    
    try {
      await supabase
        .from('applications')
        .update({
          aml_pep_risk_score: results.riskScore,
          aml_pep_risk_level: results.riskLevel,
          aml_pep_screening_id: results.screeningId,
          aml_pep_has_matches: results.hasMatches,
          aml_pep_screening_completed: true,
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
      console.error('Failed to update application with AML/PEP results:', error);
    }
  }

  /**
   * Get screening results
   */
  async getScreeningResults(screeningId) {
    const supabase = getSupabase();
    
    const { data: screening, error } = await supabase
      .from('aml_pep_screenings')
      .select('*')
      .eq('id', screeningId)
      .single();

    if (error || !screening) {
      throw new AppError('Screening not found', 404, 'SCREENING_NOT_FOUND');
    }

    return screening;
  }

  /**
   * Perform ongoing monitoring for existing customers
   */
  async performOngoingMonitoring(customerId) {
    const supabase = getSupabase();
    
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single();

      if (!customer) {
        throw new AppError('Customer not found', 404, 'CUSTOMER_NOT_FOUND');
      }

      // Perform screening
      const results = await this.performScreening(null, {
        name: customer.name,
        country: customer.country,
        dateOfBirth: customer.date_of_birth
      }, { type: 'monitoring' });

      // Log monitoring result
      await supabase
        .from('aml_monitoring_logs')
        .insert({
          customer_id: customerId,
          screening_id: results.screeningId,
          risk_score: results.riskScore,
          risk_level: results.riskLevel,
          has_new_matches: results.totalMatches > 0,
          created_at: new Date().toISOString()
        });

      return results;
    } catch (error) {
      console.error('Ongoing monitoring failed:', error);
      throw error;
    }
  }
}

module.exports = new AMLPEPService();