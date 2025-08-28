import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  DocumentTextIcon,
  BanknotesIcon,
  CalendarIcon,
  UserIcon
} from '@heroicons/react/24/outline';

const StatusPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotification();
  const [searchForm, setSearchForm] = useState({
    applicationId: location.state?.applicationId || '',
    phone: location.state?.phone || ''
  });
  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Auto-search if we have data from navigation state
  useEffect(() => {
    if (location.state?.applicationId && location.state?.phone) {
      handleSearch();
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSearch = async (e) => {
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
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Check Application Status
          </h1>
          <p className="text-gray-600">
            Enter your application details to check the current status
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Application ID
                </label>
                <input
                  type="text"
                  name="applicationId"
                  value={searchForm.applicationId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                  placeholder="e.g., APP-2024-001"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={searchForm.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                  placeholder="e.g., +254712345678"
                  required
                />
              </div>
            </div>
            
            <div className="flex justify-center">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center px-6 py-2 bg-zinduka-navy text-white rounded-md font-medium hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" color="white" className="mr-2" />
                    Searching...
                  </>
                ) : (
                  <>
                    <MagnifyingGlassIcon className="w-5 h-5 mr-2" />
                    Check Status
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Application Details */}
        {application && (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            {/* Status Header */}
            <div className={`px-6 py-4 border-b border-gray-200 ${getStatusColor(application.status)}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(application.status)}
                  <div>
                    <h2 className="text-xl font-semibold">
                      Application {application.status}
                    </h2>
                    <p className="text-sm opacity-90">
                      {getStatusMessage(application.status)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm opacity-75">Application ID</div>
                  <div className="font-mono font-medium">{application.id}</div>
                </div>
              </div>
            </div>

            {/* Application Details */}
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Personal Information */}
                <div className="space-y-3">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <UserIcon className="w-5 h-5 mr-2 text-gray-500" />
                    Personal Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-500">Name:</span>
                      <span className="ml-2 font-medium">{application.full_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Email:</span>
                      <span className="ml-2 font-medium">{application.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Phone:</span>
                      <span className="ml-2 font-medium">{application.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Loan Details */}
                <div className="space-y-3">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <BanknotesIcon className="w-5 h-5 mr-2 text-gray-500" />
                    Loan Details
                  </h3>
                  <div className="space-y-2 text-sm">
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
                      <span className="ml-2 font-medium">{application.loan_purpose}</span>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-3">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <CalendarIcon className="w-5 h-5 mr-2 text-gray-500" />
                    Timeline
                  </h3>
                  <div className="space-y-2 text-sm">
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
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <DocumentTextIcon className="w-5 h-5 mr-2 text-gray-500" />
                    Decision Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Score Information</h4>
                      <div className="space-y-2 text-sm">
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
                        <h4 className="font-medium text-gray-900 mb-2">Explanation</h4>
                        <p className="text-sm text-gray-600">
                          {application.decision.explanation}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Recommended Products */}
                  {application.decision.recommended_products && 
                   application.decision.recommended_products.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-medium text-gray-900 mb-2">Recommended Products</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {application.decision.recommended_products.map((product, index) => (
                          <div key={index} className="bg-green-50 border border-green-200 rounded-md p-3">
                            <div className="font-medium text-green-800">{product.name}</div>
                            <div className="text-sm text-green-600">
                              {formatCurrency(product.min_amount)} - {formatCurrency(product.max_amount)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Next Steps */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Next Steps</h3>
                
                {application.status === 'APPROVED' && (
                  <div className="bg-green-50 border border-green-200 rounded-md p-4">
                    <div className="flex items-start">
                      <CheckCircleIcon className="w-5 h-5 text-green-500 mt-0.5 mr-3" />
                      <div className="text-sm text-green-800">
                        <p className="font-medium mb-1">Your loan has been approved!</p>
                        <p>You will receive disbursement details via SMS and email within 24 hours.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'REVIEW' && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                    <div className="flex items-start">
                      <ClockIcon className="w-5 h-5 text-yellow-500 mt-0.5 mr-3" />
                      <div className="text-sm text-yellow-800">
                        <p className="font-medium mb-1">Application under review</p>
                        <p>Our team is reviewing your application. This typically takes 1-3 business days.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'CONDITIONAL' && (
                  <div className="bg-orange-50 border border-orange-200 rounded-md p-4">
                    <div className="flex items-start">
                      <ExclamationTriangleIcon className="w-5 h-5 text-orange-500 mt-0.5 mr-3" />
                      <div className="text-sm text-orange-800">
                        <p className="font-medium mb-1">Additional information required</p>
                        <p>Please check your email for specific requirements or contact our support team.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {application.status === 'REJECTED' && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-4">
                    <div className="flex items-start">
                      <XCircleIcon className="w-5 h-5 text-red-500 mt-0.5 mr-3" />
                      <div className="text-sm text-red-800">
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
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <MagnifyingGlassIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Application Found
            </h3>
            <p className="text-gray-600 mb-4">
              We couldn't find an application with the provided details.
            </p>
            <p className="text-sm text-gray-500">
              Please check your Application ID and Phone Number, or contact our support team if you need assistance.
            </p>
          </div>
        )}


      </div>
    </div>
  );
};

export default StatusPage;