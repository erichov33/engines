import React, { useState, useEffect, memo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, handleAPIError } from '../../services/api';

import {
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  DocumentTextIcon,
  BanknotesIcon,
  CalendarIcon,
  UserIcon,

} from '@heroicons/react/24/outline';

const StatusPage = memo(() => {
  const location = useLocation();

  const { showError, showSuccess } = useNotification();
  const [searchForm, setSearchForm] = useState({
    applicationId: location.state?.applicationId || '',
    phone: location.state?.phone || ''
  });
  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = useCallback(async (e) => {
    if (e) e.preventDefault();
    
    if (!searchForm.applicationId || !searchForm.phone) {
      showError('Please enter both Application ID and Phone Number');
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    
    try {
      const response = await applicationsAPI.getStatus(
        searchForm.applicationId,
        searchForm.phone
      );
      setApplication(response.data.application);
      showSuccess('Application found!');
    } catch (error) {
      console.error('Status check failed:', error);
      setApplication(null);
      showError(handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, [searchForm.applicationId, searchForm.phone, showError, showSuccess]);

  // Auto-search if we have data from navigation state
  useEffect(() => {
    if (location.state?.applicationId && location.state?.phone) {
      handleSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.applicationId, location.state?.phone]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchForm(prev => ({ ...prev, [name]: value }));
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircleIcon className="w-8 h-8 text-green-500" />;
      case 'REJECTED':
        return <XCircleIcon className="w-8 h-8 text-red-500" />;
      case 'REVIEW':
        return <ClockIcon className="w-8 h-8 text-yellow-500" />;
      case 'CONDITIONAL':
        return <ExclamationTriangleIcon className="w-8 h-8 text-orange-500" />;
      default:
        return <ClockIcon className="w-8 h-8 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'APPROVED':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'REJECTED':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'REVIEW':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'CONDITIONAL':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusMessage = (status) => {
    switch (status) {
      case 'APPROVED':
        return 'Congratulations! Your loan application has been approved.';
      case 'REJECTED':
        return 'Unfortunately, your loan application has been rejected.';
      case 'REVIEW':
        return 'Your application is under review. We\'ll notify you once a decision is made.';
      case 'CONDITIONAL':
        return 'Your application requires additional information or documentation.';
      default:
        return 'Your application is being processed.';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10 lg:mb-12">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full mb-4 sm:mb-5 lg:mb-6">
            <DocumentTextIcon className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4 sm:mb-5 lg:mb-6 px-4">
            Check Your Application Status
          </h1>
          <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed px-4">
            Enter your application details to view the current status and track your progress
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-4 sm:p-6 lg:p-8 mb-8 sm:mb-10 lg:mb-12 backdrop-blur-sm">
          <form onSubmit={handleSearch} className="space-y-4 sm:space-y-5 lg:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-800 mb-2 sm:mb-3">
                  Application ID
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="applicationId"
                    value={searchForm.applicationId}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 text-gray-900 placeholder-gray-400 text-sm sm:text-base"
                    placeholder="e.g., APP-2024-001"
                    required
                  />
                  <DocumentTextIcon className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-800 mb-2 sm:mb-3">
                  Phone Number
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    name="phone"
                    value={searchForm.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 text-gray-900 placeholder-gray-400 text-sm sm:text-base"
                    placeholder="e.g., +254712345678"
                    required
                  />
                  <UserIcon className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                </div>
              </div>
            </div>
            
            <div className="flex justify-center pt-2 sm:pt-3 lg:pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-2.5 px-6 sm:py-3 sm:px-8 rounded-lg sm:rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 sm:space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none text-sm sm:text-base"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white mr-2"></div>
                    Searching...
                  </>
                ) : (
                  <>
                    <MagnifyingGlassIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Check Status</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Application Details */}
        {application && (
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 overflow-hidden animate-fade-in-up">
            {/* Status Header */}
            <div className={`px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-blue-50 transition-all duration-300 ${getStatusColor(application.status)}`}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3 sm:space-x-4 animate-slide-in-left">
                  <div className="transition-transform duration-300 hover:scale-110">
                    {getStatusIcon(application.status)}
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl lg:text-2xl font-bold">
                      Application {application.status}
                    </h2>
                    <p className="text-sm sm:text-base opacity-90 mt-1">
                      {getStatusMessage(application.status)}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right animate-slide-in-right">
                  <div className="text-xs sm:text-sm opacity-75 font-medium">Application ID</div>
                  <div className="font-mono font-bold text-sm sm:text-base lg:text-lg break-all">{application.id}</div>
                </div>
              </div>
            </div>

            {/* Application Details */}
            <div className="p-4 sm:p-6 lg:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {/* Personal Information */}
                <div className="space-y-2 sm:space-y-3 animate-fade-in-up animation-delay-100">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 flex items-center transition-all duration-300 hover:text-blue-600">
                    <UserIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-gray-500 transition-transform duration-300 hover:scale-110" />
                    Personal Information
                  </h3>
                  <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <div>
                      <span className="text-gray-500">Name:</span>
                      <span className="ml-2 font-medium break-words">{application.full_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Email:</span>
                      <span className="ml-2 font-medium break-all">{application.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Phone:</span>
                      <span className="ml-2 font-medium">{application.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Loan Details */}
                <div className="space-y-2 sm:space-y-3 animate-fade-in-up animation-delay-200">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 flex items-center transition-all duration-300 hover:text-green-600">
                    <BanknotesIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-gray-500 transition-transform duration-300 hover:scale-110" />
                    Loan Details
                  </h3>
                  <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <div>
                      <span className="text-gray-500">Product:</span>
                      <span className="ml-2 font-medium capitalize">
                        {application.product_type.replace('_', ' ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Amount:</span>
                      <span className="ml-2 font-medium">
                        {formatCurrency(application.loan_amount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Purpose:</span>
                      <span className="ml-2 font-medium break-words">{application.loan_purpose}</span>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-2 sm:space-y-3 sm:col-span-2 lg:col-span-1 animate-fade-in-up animation-delay-300">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 flex items-center transition-all duration-300 hover:text-purple-600">
                    <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-gray-500 transition-transform duration-300 hover:scale-110" />
                    Timeline
                  </h3>
                  <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                    <div>
                      <span className="text-gray-500">Submitted:</span>
                      <span className="ml-2 font-medium">
                        {formatDate(application.created_at)}
                      </span>
                    </div>
                    {application.updated_at !== application.created_at && (
                      <div>
                        <span className="text-gray-500">Last Updated:</span>
                        <span className="ml-2 font-medium">
                          {formatDate(application.updated_at)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Decision Details */}
              {application.decision && (
                <div className="mt-4 pt-4 sm:mt-6 sm:pt-6 border-t border-gray-200">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4 flex items-center">
                    <DocumentTextIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-gray-500" />
                    Decision Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">Score Information</h4>
                      <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                        <div>
                          <span className="text-gray-500">Score:</span>
                          <span className="ml-2 font-medium">
                            {application.decision.score}/100
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Decision:</span>
                          <span className={`ml-2 font-medium ${
                            application.decision.decision === 'APPROVED' ? 'text-green-600' :
                            application.decision.decision === 'REJECTED' ? 'text-red-600' :
                            'text-yellow-600'
                          }`}>
                            {application.decision.decision}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {application.decision.explanation && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">Explanation</h4>
                        <p className="text-xs sm:text-sm text-gray-600">
                          {application.decision.explanation}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Enhanced Product Recommendations */}
                  {application.decision.recommended_products && 
                   application.decision.recommended_products.length > 0 && (
                    <div className="mt-4 sm:mt-6">
                      <h4 className="font-medium text-gray-900 mb-3 sm:mb-4 flex items-center text-sm sm:text-base">
                        <BanknotesIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-green-500" />
                        {application.status === 'APPROVED' ? 'Your Approved Products' : 'Recommended Products'}
                      </h4>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                        {application.decision.recommended_products.map((product, index) => (
                          <div key={index} className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-3 space-y-2 sm:space-y-0">
                              <div>
                                <h5 className="font-semibold text-gray-900 text-sm sm:text-base">{product.productName || product.name}</h5>
                                <p className="text-xs sm:text-sm text-gray-600 capitalize">{product.productType} Loan</p>
                              </div>
                              {application.status === 'APPROVED' && (
                                <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full self-start">
                                  Approved
                                </span>
                              )}
                            </div>
                            
                            <div className="space-y-1.5 sm:space-y-2 mb-3 sm:mb-4">
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-gray-600">Recommended Amount:</span>
                                <span className="font-medium text-green-600">
                                  {formatCurrency(product.recommendedAmount)}
                                </span>
                              </div>
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-gray-600">Interest Rate:</span>
                                <span className="font-medium">{product.interestRate}% per month</span>
                              </div>
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-gray-600">Term:</span>
                                <span className="font-medium">{product.termMonths} months</span>
                              </div>
                            </div>
                            
                            {/* Benefits */}
                            {product.benefits && product.benefits.length > 0 && (
                              <div className="mb-3 sm:mb-4">
                                <h6 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">Benefits:</h6>
                                <ul className="text-xs text-gray-600 space-y-1">
                                  {product.benefits.slice(0, 3).map((benefit, idx) => (
                                    <li key={idx} className="flex items-start">
                                      <CheckCircleIcon className="w-3 h-3 text-green-500 mr-1 mt-0.5 flex-shrink-0" />
                                      <span className="break-words">{benefit}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            
                            {/* Next Steps for Approved */}
                            {application.status === 'APPROVED' && product.nextSteps && (
                              <div className="mb-3 sm:mb-4">
                                <h6 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">Next Steps:</h6>
                                <ul className="text-xs text-gray-600 space-y-1">
                                  {product.nextSteps.slice(0, 2).map((step, idx) => (
                                    <li key={idx} className="flex items-start">
                                      <span className="bg-blue-100 text-blue-800 text-xs rounded-full w-4 h-4 flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
                                        {idx + 1}
                                      </span>
                                      <span className="break-words">{step}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            
                            {application.status === 'APPROVED' && (
                              <button className="w-full bg-green-600 text-white text-xs sm:text-sm font-medium py-2 px-3 sm:px-4 rounded-md hover:bg-green-700 transition-colors">
                                Apply for This Product
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Alternative Suggestions for Declined Applications */}
                  {application.status === 'REJECTED' && application.decision.alternative_suggestions && (
                    <div className="mt-4 sm:mt-6">
                      <h4 className="font-medium text-gray-900 mb-3 sm:mb-4 flex items-center text-sm sm:text-base">
                        <ExclamationTriangleIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-orange-500" />
                        Alternative Options
                      </h4>
                      
                      {JSON.parse(application.decision.alternative_suggestions).alternatives.map((alternative, index) => (
                        <div key={index} className="bg-orange-50 border border-orange-200 rounded-lg p-3 sm:p-4 mb-3 sm:mb-4">
                          <h5 className="font-semibold text-orange-900 mb-2 text-sm sm:text-base">{alternative.title}</h5>
                          <p className="text-xs sm:text-sm text-orange-800 mb-3">{alternative.description}</p>
                          <ul className="text-xs sm:text-sm text-orange-700 space-y-1 mb-3">
                            {alternative.suggestions.map((suggestion, idx) => (
                              <li key={idx} className="flex items-start">
                                <CheckCircleIcon className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500 mr-2 mt-0.5 flex-shrink-0" />
                                <span className="break-words">{suggestion}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="text-xs text-orange-600">
                            <strong>Timeframe:</strong> {alternative.timeframe}
                          </div>
                        </div>
                      ))}
                      
                      {/* Reapplication Advice */}
                      {JSON.parse(application.decision.alternative_suggestions).reapplicationAdvice && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                          <h5 className="font-semibold text-blue-900 mb-2 text-sm sm:text-base">Reapplication Guidance</h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                            <div>
                              <h6 className="font-medium text-blue-800 mb-2">Wait Period:</h6>
                              <p className="text-blue-700">
                                {JSON.parse(application.decision.alternative_suggestions).reapplicationAdvice.waitPeriod}
                              </p>
                            </div>
                            <div>
                              <h6 className="font-medium text-blue-800 mb-2">Focus Areas:</h6>
                              <ul className="text-blue-700 space-y-1">
                                {JSON.parse(application.decision.alternative_suggestions).reapplicationAdvice.improvementAreas.map((area, idx) => (
                                  <li key={idx} className="flex items-start">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2 mt-1.5 flex-shrink-0"></span>
                                    <span className="break-words">{area}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Next Steps */}
              <div className="mt-4 pt-4 sm:mt-6 sm:pt-6 border-t border-gray-200">
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Next Steps</h3>
                
                {application.status === 'APPROVED' && (
                  <div className="bg-green-50 border border-green-200 rounded-md p-3 sm:p-4">
                    <div className="flex items-start">
                      <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 mt-0.5 mr-2 sm:mr-3 flex-shrink-0" />
                      <div className="text-xs sm:text-sm text-green-800">
                        <p className="font-medium mb-1">Your loan has been approved!</p>
                        <p>You will receive disbursement details via SMS and email within 24 hours.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'REVIEW' && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 sm:p-4">
                    <div className="flex items-start">
                      <ClockIcon className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500 mt-0.5 mr-2 sm:mr-3 flex-shrink-0" />
                      <div className="text-xs sm:text-sm text-yellow-800">
                        <p className="font-medium mb-1">Application under review</p>
                        <p>Our team is reviewing your application. This typically takes 1-3 business days.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'CONDITIONAL' && (
                  <div className="bg-orange-50 border border-orange-200 rounded-md p-3 sm:p-4">
                    <div className="flex items-start">
                      <ExclamationTriangleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 mt-0.5 mr-2 sm:mr-3 flex-shrink-0" />
                      <div className="text-xs sm:text-sm text-orange-800">
                        <p className="font-medium mb-1">Additional information required</p>
                        <p>Please check your email for specific requirements or contact our support team.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'REJECTED' && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-3 sm:p-4">
                    <div className="flex items-start">
                      <XCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 mt-0.5 mr-2 sm:mr-3 flex-shrink-0" />
                      <div className="text-xs sm:text-sm text-red-800">
                        <p className="font-medium mb-1">Application not approved</p>
                        <p>You may reapply after 30 days or contact our support team for more information.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* No Results */}
        {hasSearched && !application && !isLoading && (
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8 lg:p-12 animate-fade-in">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-red-100 rounded-full mb-4 sm:mb-6 animate-bounce-in">
                <XCircleIcon className="w-8 h-8 sm:w-10 sm:h-10 text-red-500" />
              </div>
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 animate-slide-up">
                Application Not Found
              </h3>
              <p className="text-sm sm:text-base lg:text-lg text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto leading-relaxed px-4 animate-slide-up animation-delay-100">
                No application found with the provided details. Please verify your Application ID and Phone Number and try again.
              </p>
              <button
                onClick={() => {
                  setSearchForm({ applicationId: '', phone: '' });
                  setHasSearched(false);
                  setApplication(null);
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-2.5 px-6 sm:py-3 sm:px-8 rounded-lg sm:rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 hover:scale-105 text-sm sm:text-base animate-slide-up animation-delay-200 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
              >
                Search Again
              </button>
            </div>
          </div>
        )}


      </div>
    </div>
  );
});

export default StatusPage;