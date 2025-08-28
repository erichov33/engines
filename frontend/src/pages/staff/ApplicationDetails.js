import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  ArrowLeftIcon,
  DocumentTextIcon,
  UserIcon,
  BanknotesIcon,
  PhoneIcon,
  EnvelopeIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  DocumentArrowDownIcon,
  EyeIcon,
  StarIcon,
  TrophyIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

const ApplicationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotification();
  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchApplication = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await applicationsAPI.getById(id);
      setApplication(response.data);
    } catch (error) {
      console.error('Failed to fetch application:', error);
      showError(handleAPIError(error));
      navigate('/staff/applications');
    } finally {
      setIsLoading(false);
    }
  }, [id, showError, navigate]);

  useEffect(() => {
    fetchApplication();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleVerifyDocuments = async () => {
    try {
      setIsVerifying(true);
      await applicationsAPI.verifyDocuments(id);
      showSuccess('Documents verified successfully');
      await fetchApplication(); // Refresh data
    } catch (error) {
      console.error('Failed to verify documents:', error);
      showError(handleAPIError(error));
    } finally {
      setIsVerifying(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircleIcon className="w-6 h-6 text-green-500" />;
      case 'REJECTED':
        return <XCircleIcon className="w-6 h-6 text-red-500" />;
      case 'REVIEW':
        return <ClockIcon className="w-6 h-6 text-yellow-500" />;
      case 'CONDITIONAL':
        return <ExclamationTriangleIcon className="w-6 h-6 text-orange-500" />;
      default:
        return <ClockIcon className="w-6 h-6 text-gray-500" />;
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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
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

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getScoreGrade = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading application details..." />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Not Found</h2>
          <p className="text-gray-600 mb-4">The requested application could not be found.</p>
          <Link
            to="/staff/applications"
            className="inline-flex items-center px-4 py-2 bg-zinduka-navy text-white rounded-md hover:bg-zinduka-navy-dark"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back to Applications
          </Link>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: DocumentTextIcon },
    { id: 'personal', name: 'Personal Info', icon: UserIcon },
    { id: 'financial', name: 'Financial Info', icon: BanknotesIcon },
    { id: 'documents', name: 'Documents', icon: DocumentArrowDownIcon },
    { id: 'scoring', name: 'Scoring', icon: StarIcon },
    { id: 'timeline', name: 'Timeline', icon: CalendarIcon }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link
                to="/staff/applications"
                className="inline-flex items-center text-gray-600 hover:text-gray-900"
              >
                <ArrowLeftIcon className="w-5 h-5 mr-2" />
                Back to Applications
              </Link>
              <div className="h-6 border-l border-gray-300"></div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Application #{application.id}
                </h1>
                <p className="text-gray-600">
                  Submitted by {application.full_name} on {formatDate(application.created_at)}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                {getStatusIcon(application.status)}
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
                  getStatusColor(application.status)
                }`}>
                  {application.status}
                </span>
              </div>
              {application.status === 'REVIEW' && !application.documents_verified && (
                <button
                  onClick={handleVerifyDocuments}
                  disabled={isVerifying}
                  className="inline-flex items-center px-4 py-2 bg-zinduka-navy text-white rounded-md hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isVerifying ? (
                    <LoadingSpinner size="sm" color="white" />
                  ) : (
                    <>
                      <ShieldCheckIcon className="w-4 h-4 mr-2" />
                      Verify Documents
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-zinduka-gold text-zinduka-navy'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {tab.name}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Application Summary */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Application Summary</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Product Type</label>
                      <p className="mt-1 text-sm text-gray-900 capitalize">
                        {application.product_type ? application.product_type.replace('_', ' ') : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Loan Amount</label>
                      <p className="mt-1 text-sm text-gray-900 font-medium">
                        {formatCurrency(application.loan_amount)}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Loan Purpose</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {application.loan_purpose}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Repayment Period</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {application.repayment_period} months
                      </p>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h3>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <UserIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-900">{application.full_name}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <EnvelopeIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-900">{application.email}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <PhoneIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-900">{application.phone}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Score Card */}
              <div className="space-y-6">
                {application.decision && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Credit Score</h3>
                    <div className="text-center">
                      <div className={`text-4xl font-bold mb-2 ${getScoreColor(application.decision.score)}`}>
                        {application.decision.score}
                        <span className="text-lg text-gray-500">/100</span>
                      </div>
                      <div className={`text-sm font-medium mb-4 ${getScoreColor(application.decision.score)}`}>
                        {getScoreGrade(application.decision.score)}
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                        <div
                          className={`h-2 rounded-full ${
                            application.decision.score >= 80 ? 'bg-green-500' :
                            application.decision.score >= 60 ? 'bg-yellow-500' :
                            application.decision.score >= 40 ? 'bg-orange-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${application.decision.score}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-600">
                        Decision: {application.decision.decision}
                      </p>
                    </div>
                  </div>
                )}

                {/* Quick Actions */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <Link
                      to={`/staff/applications/${application.id}/documents`}
                      className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                    >
                      <DocumentArrowDownIcon className="w-4 h-4 mr-2" />
                      View Documents
                    </Link>
                    {application.decision && (
                      <Link
                        to={`/staff/applications/${application.id}/recommendations`}
                        className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <TrophyIcon className="w-4 h-4 mr-2" />
                        View Recommendations
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Personal Info Tab */}
          {activeTab === 'personal' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-6">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Full Name</label>
                  <p className="mt-1 text-sm text-gray-900">{application.full_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {new Date(application.date_of_birth).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">National ID</label>
                  <p className="mt-1 text-sm text-gray-900">{application.national_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gender</label>
                  <p className="mt-1 text-sm text-gray-900 capitalize">{application.gender}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 text-sm text-gray-900">{application.email}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <p className="mt-1 text-sm text-gray-900">{application.phone}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <p className="mt-1 text-sm text-gray-900">{application.address}</p>
                </div>
              </div>
            </div>
          )}

          {/* Financial Info Tab */}
          {activeTab === 'financial' && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6">Employment Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Employment Status</label>
                    <p className="mt-1 text-sm text-gray-900 capitalize">
                      {application.employment_status ? application.employment_status.replace('_', ' ') : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Employer Name</label>
                    <p className="mt-1 text-sm text-gray-900">{application.employer_name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Job Title</label>
                    <p className="mt-1 text-sm text-gray-900">{application.job_title}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Work Experience</label>
                    <p className="mt-1 text-sm text-gray-900">{application.work_experience} years</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Monthly Income</label>
                    <p className="mt-1 text-sm text-gray-900 font-medium">
                      {formatCurrency(application.monthly_income)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Other Income</label>
                    <p className="mt-1 text-sm text-gray-900">
                      {application.other_income ? formatCurrency(application.other_income) : 'None'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6">Loan Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Loan Amount</label>
                    <p className="mt-1 text-sm text-gray-900 font-medium">
                      {formatCurrency(application.loan_amount)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Repayment Period</label>
                    <p className="mt-1 text-sm text-gray-900">{application.repayment_period} months</p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Loan Purpose</label>
                    <p className="mt-1 text-sm text-gray-900">{application.loan_purpose}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-medium text-gray-900">Documents</h3>
                <div className="flex items-center space-x-2">
                  {application.documents_verified ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <CheckCircleIcon className="w-4 h-4 mr-1" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      <ClockIcon className="w-4 h-4 mr-1" />
                      Pending Verification
                    </span>
                  )}
                </div>
              </div>
              
              {application.documents && application.documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {application.documents.map((doc, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-900 capitalize">
                          {doc.type ? doc.type.replace('_', ' ') : 'N/A'}
                        </h4>
                        <DocumentTextIcon className="w-5 h-5 text-gray-400" />
                      </div>
                      <p className="text-xs text-gray-600 mb-3">{doc.filename}</p>
                      <button
                        onClick={() => window.open(doc.url, '_blank')}
                        className="w-full inline-flex items-center justify-center px-3 py-2 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <EyeIcon className="w-4 h-4 mr-1" />
                        View
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <DocumentTextIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No documents uploaded</p>
                </div>
              )}
            </div>
          )}

          {/* Scoring Tab */}
          {activeTab === 'scoring' && (
            <div className="space-y-6">
              {application.decision ? (
                <>
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-6">Scoring Breakdown</h3>
                    <div className="space-y-4">
                      {application.decision.explanation && application.decision.explanation.map((item, index) => (
                        <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                          <span className="text-sm text-gray-700">{item.rule}</span>
                          <div className="flex items-center space-x-2">
                            <span className={`text-sm font-medium ${
                              item.passed ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {item.score}/{item.weight}
                            </span>
                            {item.passed ? (
                              <CheckCircleIcon className="w-4 h-4 text-green-500" />
                            ) : (
                              <XCircleIcon className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Final Decision</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Total Score:</span>
                        <span className={`text-lg font-bold ${getScoreColor(application.decision.score)}`}>
                          {application.decision.score}/100
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Decision:</span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          getStatusColor(application.decision.decision)
                        }`}>
                          {application.decision.decision}
                        </span>
                      </div>
                      <div className="mt-4">
                        <span className="text-sm font-medium text-gray-700">Reason:</span>
                        <p className="text-sm text-gray-600 mt-1">{application.decision.reason}</p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <div className="text-center py-8">
                    <StarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Scoring Available</h3>
                    <p className="text-gray-600">This application has not been scored yet.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Timeline Tab */}
          {activeTab === 'timeline' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-6">Application Timeline</h3>
              <div className="flow-root">
                <ul className="-mb-8">
                  <li>
                    <div className="relative pb-8">
                      <div className="relative flex space-x-3">
                        <div>
                          <span className="h-8 w-8 rounded-full bg-zinduka-navy flex items-center justify-center ring-8 ring-white">
                            <DocumentTextIcon className="w-4 h-4 text-white" />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                          <div>
                            <p className="text-sm text-gray-500">
                              Application submitted
                            </p>
                          </div>
                          <div className="text-right text-sm whitespace-nowrap text-gray-500">
                            {formatDate(application.created_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                  
                  {application.documents_verified && (
                    <li>
                      <div className="relative pb-8">
                        <div className="relative flex space-x-3">
                          <div>
                            <span className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center ring-8 ring-white">
                              <ShieldCheckIcon className="w-4 h-4 text-white" />
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-sm text-gray-500">
                                Documents verified
                              </p>
                            </div>
                            <div className="text-right text-sm whitespace-nowrap text-gray-500">
                              {formatDate(application.updated_at)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  )}
                  
                  {application.decision && (
                    <li>
                      <div className="relative">
                        <div className="relative flex space-x-3">
                          <div>
                            <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                              application.decision.decision === 'APPROVED' ? 'bg-green-500' :
                              application.decision.decision === 'REJECTED' ? 'bg-red-500' :
                              'bg-yellow-500'
                            }`}>
                              {application.decision.decision === 'APPROVED' ? (
                                <CheckCircleIcon className="w-4 h-4 text-white" />
                              ) : application.decision.decision === 'REJECTED' ? (
                                <XCircleIcon className="w-4 h-4 text-white" />
                              ) : (
                                <ClockIcon className="w-4 h-4 text-white" />
                              )}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-sm text-gray-500">
                                Decision: {application.decision.decision}
                              </p>
                            </div>
                            <div className="text-right text-sm whitespace-nowrap text-gray-500">
                              {formatDate(application.decision.created_at)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationDetailPage;