import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  PlayIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
  CogIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

const AutomatedUnderwriting = () => {
  const { showError, showSuccess } = useNotification();
  const [isProcessing, setIsProcessing] = useState(false);
  const [processResult, setProcessResult] = useState(null);
  const [inputVariables, setInputVariables] = useState({
    applicantAge: '',
    collateralValue: '',
    loanAmount: '',
    creditScore: '',
    monthlyIncome: '',
    existingEMI: '',
    employmentType: '',
    propertyType: '',
    loanTenure: '',
    applicantAddress: '',
    applicantPincode: ''
  });

  const keyInputVariables = [
    'Applicant Age',
    'Collateral Value',
    'Loan Amount',
    'Credit Score',
    'Monthly Income',
    'Existing EMI',
    'Employment Type',
    'Property Type',
    'Loan Tenure',
    'Applicant Address',
    'Applicant Pincode'
  ];

  const automatedUnderwritingOutput = [
    'Risk Category Decision',
    'Risk Compliance Decision',
    'Credit Approval Decision',
    'Loan Eligibility Amount',
    'Interest Rate',
    'Loan Tenure Recommendation',
    'Eligibility Ratio Threshold',
    'Property Valuation',
    'Legal Due Diligence',
    'Commercial Underwriting Required'
  ];

  const handleRunUnderwriting = async () => {
    // Validate required fields
    const requiredFields = ['applicantAge', 'collateralValue', 'loanAmount', 'creditScore', 'monthlyIncome'];
    const missingFields = requiredFields.filter(field => !inputVariables[field]);
    
    if (missingFields.length > 0) {
      showError('Please fill in all required fields');
      return;
    }

    setIsProcessing(true);
    
    // Simulate processing delay
    setTimeout(() => {
      const result = {
        riskCategory: 'LOW RISK',
        riskCompliance: 'APPROVED',
        creditApproval: 'APPROVED',
        eligibleAmount: Math.floor(parseInt(inputVariables.loanAmount) * 0.85),
        interestRate: '8.5%',
        recommendedTenure: '20 years',
        eligibilityRatio: '75%',
        propertyValuation: 'REQUIRED',
        legalDueDiligence: 'PENDING',
        commercialUnderwriting: 'NOT REQUIRED',
        processedAt: new Date().toISOString()
      };
      
      setProcessResult(result);
      setIsProcessing(false);
      showSuccess('Automated underwriting completed successfully');
    }, 3000);
  };

  const handleInputChange = (field, value) => {
    setInputVariables(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getResultColor = (value) => {
    if (value.includes('APPROVED') || value.includes('LOW RISK')) {
      return 'text-green-600 bg-green-50 border-green-200';
    } else if (value.includes('PENDING') || value.includes('REQUIRED')) {
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    } else if (value.includes('REJECTED') || value.includes('HIGH RISK')) {
      return 'text-red-600 bg-red-50 border-red-200';
    }
    return 'text-blue-600 bg-blue-50 border-blue-200';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Automated Underwriting – Retail Loan</h1>
              <p className="text-gray-600">
                Automated loan processing and risk assessment system
              </p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span>WORKFLOW</span>
              <span className="text-blue-600 font-medium">v2.1</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Key Input Variables */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg p-6 text-white">
              <h2 className="text-xl font-bold mb-6">KEY INPUT VARIABLES</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Applicant Age *</label>
                  <input
                    type="number"
                    value={inputVariables.applicantAge}
                    onChange={(e) => handleInputChange('applicantAge', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter age"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Collateral Value *</label>
                  <input
                    type="number"
                    value={inputVariables.collateralValue}
                    onChange={(e) => handleInputChange('collateralValue', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter value"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Loan Amount *</label>
                  <input
                    type="number"
                    value={inputVariables.loanAmount}
                    onChange={(e) => handleInputChange('loanAmount', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter amount"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Credit Score *</label>
                  <input
                    type="number"
                    value={inputVariables.creditScore}
                    onChange={(e) => handleInputChange('creditScore', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter score"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Monthly Income *</label>
                  <input
                    type="number"
                    value={inputVariables.monthlyIncome}
                    onChange={(e) => handleInputChange('monthlyIncome', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter income"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Existing EMI</label>
                  <input
                    type="number"
                    value={inputVariables.existingEMI}
                    onChange={(e) => handleInputChange('existingEMI', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter EMI"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Employment Type</label>
                  <select
                    value={inputVariables.employmentType}
                    onChange={(e) => handleInputChange('employmentType', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                  >
                    <option value="" className="text-gray-900">Select type</option>
                    <option value="Salaried" className="text-gray-900">Salaried</option>
                    <option value="Self-Employed" className="text-gray-900">Self-Employed</option>
                    <option value="Business" className="text-gray-900">Business</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Property Type</label>
                  <select
                    value={inputVariables.propertyType}
                    onChange={(e) => handleInputChange('propertyType', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                  >
                    <option value="" className="text-gray-900">Select type</option>
                    <option value="Residential" className="text-gray-900">Residential</option>
                    <option value="Commercial" className="text-gray-900">Commercial</option>
                    <option value="Plot" className="text-gray-900">Plot</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Loan Tenure</label>
                  <input
                    type="number"
                    value={inputVariables.loanTenure}
                    onChange={(e) => handleInputChange('loanTenure', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Years"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Applicant Address</label>
                  <textarea
                    value={inputVariables.applicantAddress}
                    onChange={(e) => handleInputChange('applicantAddress', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter address"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Applicant Pincode</label>
                  <input
                    type="text"
                    value={inputVariables.applicantPincode}
                    onChange={(e) => handleInputChange('applicantPincode', e.target.value)}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                    placeholder="Enter pincode"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Processing Section */}
          <div className="lg:col-span-1 flex flex-col justify-center">
            <div className="text-center">
              {/* Processing Icon */}
              <div className="mb-8">
                <div className="mx-auto w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center">
                  {isProcessing ? (
                    <div className="animate-spin">
                      <CogIcon className="w-16 h-16 text-blue-600" />
                    </div>
                  ) : (
                    <ChartBarIcon className="w-16 h-16 text-gray-400" />
                  )}
                </div>
              </div>

              {/* Processing Text */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {isProcessing ? 'Processing...' : 'Ready to Process'}
                </h3>
                <p className="text-gray-600">
                  {isProcessing 
                    ? 'Engine calculations based on defined criteria and verification.' 
                    : 'Click the button below to start automated underwriting.'}
                </p>
              </div>

              {/* Run Button */}
              <button
                onClick={handleRunUnderwriting}
                disabled={isProcessing}
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <CogIcon className="w-5 h-5 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <PlayIcon className="w-5 h-5 mr-2" />
                    RUN AUTOMATED UNDERWRITING
                  </>
                )}
              </button>

              {/* Arrow */}
              {!isProcessing && (
                <div className="mt-8">
                  <ArrowRightIcon className="w-8 h-8 text-gray-400 mx-auto" />
                </div>
              )}
            </div>
          </div>

          {/* Automated Underwriting Output */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-lg p-6 text-white">
              <h2 className="text-xl font-bold mb-6">AUTOMATED UNDERWRITING (OUTPUT)</h2>
              
              {processResult ? (
                <div className="space-y-4">
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Risk Category Decision</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.riskCategory)} text-gray-900`}>
                      {processResult.riskCategory}
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Risk Compliance Decision</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.riskCompliance)} text-gray-900`}>
                      {processResult.riskCompliance}
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Credit Approval Decision</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.creditApproval)} text-gray-900`}>
                      {processResult.creditApproval}
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Loan Eligibility Amount</div>
                    <div className="text-lg font-bold">${processResult.eligibleAmount?.toLocaleString()}</div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Interest Rate</div>
                    <div className="text-lg font-bold">{processResult.interestRate}</div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Loan Tenure Recommendation</div>
                    <div className="text-lg font-bold">{processResult.recommendedTenure}</div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Eligibility Ratio Threshold</div>
                    <div className="text-lg font-bold">{processResult.eligibilityRatio}</div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Property Valuation</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.propertyValuation)} text-gray-900`}>
                      {processResult.propertyValuation}
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Legal Due Diligence</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.legalDueDiligence)} text-gray-900`}>
                      {processResult.legalDueDiligence}
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">Commercial Underwriting Required</div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getResultColor(processResult.commercialUnderwriting)} text-gray-900`}>
                      {processResult.commercialUnderwriting}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {automatedUnderwritingOutput.map((item, index) => (
                    <div key={index} className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-white/60 rounded-full mr-3"></div>
                      {item}
                    </div>
                  ))}
                  
                  <div className="mt-6 p-4 bg-white/10 rounded-lg text-center">
                    <DocumentTextIcon className="w-8 h-8 mx-auto mb-2 opacity-60" />
                    <div className="text-sm opacity-80">Results will appear here after processing</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-center">
              <LoadingSpinner size="sm" />
              <span className="ml-3 text-gray-600">Running automated underwriting engine...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AutomatedUnderwriting;