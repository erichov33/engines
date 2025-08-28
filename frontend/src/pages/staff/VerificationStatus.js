import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const VerificationStatus = () => {
  const { showError, showSuccess } = useNotification();
  const [verifications, setVerifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [verificationForm, setVerificationForm] = useState({
    verificationType: 'Real-time Identity Verification',
    entity: 'Applicant',
    vendor: ''
  });
  const [filters, setFilters] = useState({
    search: '',
    requestType: 'all',
    status: 'all'
  });

  // Load verifications on component mount
  useEffect(() => {
    loadVerifications();
  }, []);

  const loadVerifications = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/verification/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Transform API data to match our component structure
        const transformedVerifications = data.recentActivity?.map(activity => ({
          id: activity.id,
          transaction_id: activity.transactionId || `TXN_${activity.id}`,
          initiated_at: activity.createdAt,
          request_type: activity.verificationType,
          entity: activity.entity || 'Applicant',
          vendor: activity.vendor || 'Unknown',
          status: activity.status,
          remarks: activity.remarks || 'Verification in progress',
          sent_link: activity.verificationUrl || '#'
        })) || [];
        setVerifications(transformedVerifications);
      }
    } catch (error) {
      console.error('Error loading verifications:', error);
      // Don't show error for initial load, just use empty state
    } finally {
      setIsLoading(false);
    }
  };

  const verificationTypes = [
    'Real-time Identity Verification',
    'AML/PEP Screening',
    'Fraud Detection',
    'Credit Score',
    'Identity Verification',
    'Income Verification',
    'Employment Verification',
    'Bank Statement Analysis',
    'Biometric Verification',
    'Government Database Verification'
  ];

  const entities = [
    'Applicant',
    'Co-Applicant',
    'Guarantor',
    'Business Entity'
  ];

  const vendors = {
    'Real-time Identity Verification': ['Jumio', 'Onfido', 'Veriff', 'IDnow'],
    'AML/PEP Screening': ['Dow Jones', 'World-Check', 'ComplyAdvantage', 'LexisNexis'],
    'Fraud Detection': ['Internal Engine', 'SiftScience', 'Kount', 'Forter'],
    'Credit Score': ['CIBIL', 'Experian', 'Equifax', 'CRIF'],
    'Identity Verification': ['Aadhaar API', 'PAN Verification', 'Voter ID'],
    'Income Verification': ['ITR', 'Form 16', 'Salary Slips'],
    'Employment Verification': ['HR Verification', 'Employment Letter'],
    'Bank Statement Analysis': ['Bank API', 'Statement Upload'],
    'Biometric Verification': ['FaceTec', 'AWS Rekognition', 'Microsoft Face API'],
    'Government Database Verification': ['SSN Verification', 'DMV Records', 'HMRC Verification', 'OFAC Sanctions']
  };

  const handleInitiateVerification = async () => {
    if (!verificationForm.vendor) {
      showError('Please select a vendor');
      return;
    }

    setIsLoading(true);
    try {
      let endpoint = '';
      let payload = {
        applicantId: 'DEMO_APPLICANT_001', // In real app, this would come from context
        vendor: verificationForm.vendor,
        entity: verificationForm.entity
      };

      // Route to appropriate API endpoint based on verification type
      switch (verificationForm.verificationType) {
        case 'Real-time Identity Verification':
          endpoint = '/api/verification/identity/start';
          break;
        case 'AML/PEP Screening':
          endpoint = '/api/verification/aml-pep/screen';
          payload.fullName = 'John Doe'; // Demo data
          payload.dateOfBirth = '1990-01-01';
          payload.nationality = 'US';
          break;
        case 'Fraud Detection':
          endpoint = '/api/verification/fraud/analyze';
          payload.deviceFingerprint = 'demo_device_123';
          payload.ipAddress = '192.168.1.1';
          break;
        case 'Biometric Verification':
          endpoint = '/api/verification/biometric/initiate';
          payload.customerData = {
            firstName: 'John',
            lastName: 'Doe',
            dateOfBirth: '1990-01-01'
          };
          payload.provider = verificationForm.vendor.toLowerCase().replace(/\s+/g, '_');
          payload.verificationTypes = ['liveness', 'face_match'];
          payload.deviceInfo = {
            platform: 'web',
            browser: 'chrome'
          };
          break;
        case 'Government Database Verification':
          endpoint = '/api/verification/government/initiate';
          payload.customerData = {
            firstName: 'John',
            lastName: 'Doe',
            country: 'US',
            ssn: '123-45-6789',
            state: 'CA'
          };
          payload.documentData = {
            type: 'driving_license',
            number: 'DL123456789',
            issuedDate: '2020-01-01',
            expiryDate: '2025-01-01'
          };
          payload.verificationTypes = ['identity', 'sanctions'];
          payload.priority = 'normal';
          break;
        default:
          // Legacy verification types - create mock entry
          const newVerification = {
            id: `VER_${Date.now()}`,
            transaction_id: `TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            initiated_at: new Date().toISOString(),
            request_type: verificationForm.verificationType,
            entity: verificationForm.entity,
            vendor: verificationForm.vendor,
            status: 'INITIATED',
            remarks: 'Verification request initiated',
            sent_link: `https://verify.${verificationForm.vendor.toLowerCase()}.com/req/${Math.random().toString(36).substr(2, 9)}`
          };
          setVerifications(prev => [newVerification, ...prev]);
          setShowInitiateModal(false);
          setVerificationForm({
            verificationType: 'Real-time Identity Verification',
            entity: 'Applicant',
            vendor: ''
          });
          showSuccess('Verification request initiated successfully');
          setIsLoading(false);
          return;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok) {
        const newVerification = {
          id: result.verificationId || `VER_${Date.now()}`,
          transaction_id: result.transactionId || `TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
          initiated_at: new Date().toISOString(),
          request_type: verificationForm.verificationType,
          entity: verificationForm.entity,
          vendor: verificationForm.vendor,
          status: result.status || 'INITIATED',
          remarks: result.message || 'Verification request initiated',
          sent_link: result.verificationUrl || '#'
        };
        
        setVerifications(prev => [newVerification, ...prev]);
        showSuccess('Verification request initiated successfully');
      } else {
        showError(result.error || 'Failed to initiate verification');
      }
    } catch (error) {
      console.error('Error initiating verification:', error);
      showError('Failed to initiate verification. Please try again.');
    } finally {
      setIsLoading(false);
      setShowInitiateModal(false);
      setVerificationForm({
        verificationType: 'Real-time Identity Verification',
        entity: 'Applicant',
        vendor: ''
      });
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'FAILED':
        return <ExclamationTriangleIcon className="w-5 h-5 text-red-500" />;
      case 'INITIATED':
      case 'PENDING':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'FAILED':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'INITIATED':
      case 'PENDING':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const InitiateVerificationModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Verification Initiation Request</h3>
          <button
            onClick={() => setShowInitiateModal(false)}
            className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Verification Type *
            </label>
            <div className="relative">
              <select
                value={verificationForm.verificationType}
                onChange={(e) => setVerificationForm(prev => ({ 
                  ...prev, 
                  verificationType: e.target.value,
                  vendor: '' // Reset vendor when type changes
                }))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                {verificationTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              <ChevronDownIcon className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Entity *
            </label>
            <div className="relative">
              <select
                value={verificationForm.entity}
                onChange={(e) => setVerificationForm(prev => ({ ...prev, entity: e.target.value }))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                {entities.map(entity => (
                  <option key={entity} value={entity}>{entity}</option>
                ))}
              </select>
              <ChevronDownIcon className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vendor *
            </label>
            <div className="relative">
              <select
                value={verificationForm.vendor}
                onChange={(e) => setVerificationForm(prev => ({ ...prev, vendor: e.target.value }))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                <option value="">Select Option</option>
                {vendors[verificationForm.verificationType]?.map(vendor => (
                  <option key={vendor} value={vendor}>{vendor}</option>
                ))}
              </select>
              <ChevronDownIcon className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
            {verificationForm.verificationType === 'Credit Score' && (
              <div className="mt-2 space-y-1">
                <div className="text-xs text-gray-500">Available options:</div>
                <div className="text-xs text-blue-600">• Transunion</div>
                <div className="text-xs text-blue-600">• Equifax</div>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={() => setShowInitiateModal(false)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Cancel
          </button>
          <button
            onClick={handleInitiateVerification}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Initiate Verification
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Verification Status</h1>
              <p className="text-gray-600">
                Track and manage verification requests
              </p>
            </div>
            <button
              onClick={() => setShowInitiateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              INITIATE VERIFICATION
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Search by transaction ID..."
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Request Type
              </label>
              <select
                value={filters.requestType}
                onChange={(e) => setFilters(prev => ({ ...prev, requestType: e.target.value }))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                {verificationTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="INITIATED">Initiated</option>
                <option value="PENDING">Pending</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Verification Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center">
              <LoadingSpinner size="lg" text="Loading verifications..." />
            </div>
          ) : verifications.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Transaction ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Initiated At
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Request Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vendor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Remarks
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sent Link
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {verifications.map((verification) => (
                      <tr key={verification.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                          {verification.transaction_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(verification.initiated_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {verification.request_type}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {verification.entity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {verification.vendor}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {getStatusIcon(verification.status)}
                            <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(verification.status)}`}>
                              {verification.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {verification.remarks}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <a
                            href={verification.sent_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline"
                          >
                            View Link
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-8 text-center">
              <DocumentTextIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Found</h3>
              <p className="text-gray-500 mb-4">No verification requests have been initiated yet.</p>
              <button
                onClick={() => setShowInitiateModal(true)}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Initiate First Verification
              </button>
            </div>
          )}
        </div>

        {/* Total Records */}
        <div className="mt-4 text-sm text-gray-600">
          Total No of Records: {verifications.length}
        </div>
      </div>

      {/* Initiate Verification Modal */}
      {showInitiateModal && <InitiateVerificationModal />}
    </div>
  );
};

export default VerificationStatus;