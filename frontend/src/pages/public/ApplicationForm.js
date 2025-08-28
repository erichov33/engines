import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useDropzone } from 'react-dropzone';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { AccessibleFormField, SkipLink, AccessibleButton } from '../../components/AccessibilityEnhancements';
import {
  UserIcon,
  BanknotesIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  CloudArrowUpIcon,
  XMarkIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const ApplicationForm = ({ selectedProduct = null }) => {
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useNotification();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [, setUploadProgress] = useState({});
  const [documentProcessing, setDocumentProcessing] = useState({});
  const [processingResults, setProcessingResults] = useState({});
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [applicationData, setApplicationData] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    trigger
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      product_type: selectedProduct || 'cash-loan',
      loan_amount: '',
      loan_purpose: '',
      employment_type: 'employed',
      monthly_income: '',
      existing_loans: 'no'
    }
  });

  // Update product type when selectedProduct changes
  React.useEffect(() => {
    if (selectedProduct) {
      setValue('product_type', selectedProduct);
    }
  }, [selectedProduct, setValue]);

  const watchedValues = watch();

  const steps = [
    {
      id: 1,
      title: 'Personal Information',
      icon: UserIcon,
      fields: ['full_name', 'email', 'phone', 'id_number', 'date_of_birth']
    },
    {
      id: 2,
      title: 'Loan Details',
      icon: BanknotesIcon,
      fields: ['product_type', 'loan_amount', 'loan_purpose']
    },
    {
      id: 3,
      title: 'Employment & Income',
      icon: DocumentTextIcon,
      fields: ['employment_type', 'employer_name', 'monthly_income', 'existing_loans']
    },
    {
      id: 4,
      title: 'Document Upload',
      icon: CloudArrowUpIcon,
      fields: ['documents']
    },
    {
      id: 5,
      title: 'Review & Submit',
      icon: CheckCircleIcon,
      fields: []
    }
  ];

  const productTypes = [
    { value: 'cash-loan', label: 'Cash Loan', minAmount: 1000, maxAmount: 500000 },
    { value: 'airtime-advance', label: 'Airtime Advance', minAmount: 10, maxAmount: 1000 },
    { value: 'device-finance', label: 'Device Finance', minAmount: 5000, maxAmount: 200000 },
    { value: 'bnpl', label: 'Buy Now Pay Later', minAmount: 500, maxAmount: 100000 }
  ];

  const requiredDocuments = [
    { type: 'id', label: 'National ID/Passport', required: true },
    { type: 'payslip', label: 'Recent Payslip', required: true },
    { type: 'bank_statement', label: 'Bank Statement (3 months)', required: true },
    { type: 'employment_letter', label: 'Employment Letter', required: false }
  ];

  const processDocumentWithOCR = useCallback(async (file, docType) => {
    try {
      setDocumentProcessing(prev => ({ ...prev, [docType]: true }));
      
      const formData = new FormData();
      formData.append('document', file);
      formData.append('documentType', docType);
      
      // Add expected data for validation
      const expectedData = {
        fullName: watchedValues.full_name,
        idNumber: watchedValues.id_number,
        monthlyIncome: watchedValues.monthly_income
      };
      formData.append('expectedData', JSON.stringify(expectedData));
      
      const response = await fetch('/api/documents/process', {
        method: 'POST',
        body: formData
      });
      
      const result = await response.json();
      
      if (result.success) {
        setProcessingResults(prev => ({ ...prev, [docType]: result.processing }));
        
        if (result.processing.isValid) {
          showSuccess(`${file.name} processed successfully - Document validated`);
        } else {
          showWarning(`${file.name} processed but validation issues found: ${result.processing.errors.join(', ')}`);
        }
      } else {
        throw new Error(result.message || 'Processing failed');
      }
    } catch (error) {
      console.error('OCR processing failed:', error);
      showError(`Failed to process ${file.name}: ${error.message}`);
      setProcessingResults(prev => ({ ...prev, [docType]: { isValid: false, errors: ['Processing failed'] } }));
    } finally {
      setDocumentProcessing(prev => ({ ...prev, [docType]: false }));
    }
  }, [watchedValues.full_name, watchedValues.id_number, watchedValues.monthly_income, showSuccess, showWarning, showError]);

  const onDrop = useCallback(async (acceptedFiles, rejectedFiles, docType) => {
    if (rejectedFiles.length > 0) {
      showWarning('Some files were rejected. Please check file size and format.');
      return;
    }

    const file = acceptedFiles[0];
    if (file) {
      setUploadedFiles(prev => ({ ...prev, [docType]: file }));
      setUploadProgress(prev => ({ ...prev, [docType]: 100 }));
      
      // Process document with OCR
      await processDocumentWithOCR(file, docType);
    }
  }, [showWarning, processDocumentWithOCR]);

  const removeFile = (docType) => {
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[docType];
      return newFiles;
    });
    setUploadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[docType];
      return newProgress;
    });
    setDocumentProcessing(prev => {
      const newProcessing = { ...prev };
      delete newProcessing[docType];
      return newProcessing;
    });
    setProcessingResults(prev => {
      const newResults = { ...prev };
      delete newResults[docType];
      return newResults;
    });
  };

  const validateStep = async (step) => {
    const stepFields = steps.find(s => s.id === step)?.fields || [];
    const isValid = await trigger(stepFields);
    
    if (step === 4) {
      // Check required documents
      const requiredDocs = requiredDocuments.filter(doc => doc.required);
      const missingDocs = requiredDocs.filter(doc => !uploadedFiles[doc.type]);
      
      if (missingDocs.length > 0) {
        showError(`Please upload required documents: ${missingDocs.map(d => d.label).join(', ')}`);
        return false;
      }
    }
    
    return isValid;
  };

  const nextStep = async () => {
    const isValid = await validateStep(currentStep);
    if (isValid && currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    
    try {
      // Create FormData for file upload
      const formData = new FormData();
      
      // Add form fields
      Object.keys(data).forEach(key => {
        if (data[key] !== null && data[key] !== undefined) {
          formData.append(key, data[key]);
        }
      });
      
      // Add uploaded files
      Object.keys(uploadedFiles).forEach(docType => {
        formData.append('documents', uploadedFiles[docType]);
        formData.append('document_types', docType);
      });
      
      const response = await applicationsAPI.submit(formData);
      
      // Store application data for confirmation modal
      setApplicationData({
        applicationId: response.data.application.id,
        referenceNumber: response.data.application.reference_number,
        phone: data.phone,
        email: data.email,
        amount: data.loan_amount,
        productType: productTypes.find(p => p.value === data.product_type)?.label
      });
      
      setShowConfirmation(true);
      
    } catch (error) {
      console.error('Application submission failed:', error);
      showError(handleAPIError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const ConfirmationModal = () => {
    if (!showConfirmation || !applicationData) return null;

    const handleContinue = () => {
      setShowConfirmation(false);
      navigate('/status', {
        state: {
          applicationId: applicationData.applicationId,
          phone: applicationData.phone
        }
      });
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-md w-full p-6">
          <div className="text-center mb-6">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Application Submitted Successfully!
            </h3>
            <p className="text-sm text-gray-500">
              Your loan application has been received and is being processed.
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-medium text-gray-900 mb-3">Application Details:</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Reference Number:</span>
                <span className="font-medium text-zinduka-navy">{applicationData.referenceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Product:</span>
                <span className="font-medium">{applicationData.productType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-medium">${parseInt(applicationData.amount).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Contact:</span>
                <span className="font-medium">{applicationData.phone}</span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
            <h4 className="font-medium text-blue-900 mb-2">Next Steps:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• We'll review your application within 24-48 hours</li>
              <li>• You'll receive SMS/email updates on your application status</li>
              <li>• Keep your phone accessible for verification calls</li>
              <li>• Check your application status anytime using your reference number</li>
            </ul>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={handleContinue}
              className="flex-1 bg-zinduka-navy text-white px-4 py-2 rounded-md font-medium hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2"
            >
              Track Application
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md font-medium hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  };

  const DocumentUpload = ({ docType, label, required }) => {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop: (accepted, rejected) => onDrop(accepted, rejected, docType),
      accept: {
        'image/*': ['.jpeg', '.jpg', '.png'],
        'application/pdf': ['.pdf']
      },
      maxSize: 5 * 1024 * 1024, // 5MB
      multiple: false
    });

    const isUploaded = uploadedFiles[docType];
    const isProcessing = documentProcessing[docType];
    const processingResult = processingResults[docType];

    return (
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </span>
          {isUploaded && !isProcessing && (
            <button
              type="button"
              onClick={() => removeFile(docType)}
              className="text-red-500 hover:text-red-700"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          )}
        </div>
        
        {isUploaded ? (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              {isProcessing ? (
                <>
                  <LoadingSpinner size="sm" className="text-blue-500" />
                  <span className="text-sm text-blue-600">Processing document...</span>
                </>
              ) : processingResult ? (
                <>
                  {processingResult.isValid ? (
                    <CheckCircleIcon className="w-5 h-5 text-green-500" />
                  ) : (
                    <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500" />
                  )}
                  <span className={`text-sm ${
                    processingResult.isValid ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {uploadedFiles[docType].name}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircleIcon className="w-5 h-5 text-green-500" />
                  <span className="text-sm text-green-600">{uploadedFiles[docType].name}</span>
                </>
              )}
            </div>
            
            {processingResult && (
              <div className={`text-xs p-2 rounded ${
                processingResult.isValid 
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">
                    {processingResult.isValid ? 'Document Validated' : 'Validation Issues'}
                  </span>
                  <span className="text-xs opacity-75">
                    Confidence: {processingResult.confidence}%
                  </span>
                </div>
                {processingResult.errors && processingResult.errors.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 mt-2">
                    {processingResult.errors.map((error, index) => (
                      <li key={index} className="text-xs">{error}</li>
                    ))}
                  </ul>
                )}
                {processingResult.extractedData && Object.keys(processingResult.extractedData).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-current border-opacity-20">
                    <span className="font-medium text-xs">Extracted Information:</span>
                    <div className="mt-1 space-y-1">
                      {Object.entries(processingResult.extractedData).map(([key, value]) => (
                        <div key={key} className="text-xs flex justify-between">
                          <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                          <span className="font-medium">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`cursor-pointer p-4 text-center rounded-md transition-colors ${
              isDragActive
                ? 'bg-zinduka-gold bg-opacity-10 border-zinduka-gold'
                : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <input {...getInputProps()} />
            <CloudArrowUpIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              {isDragActive
                ? 'Drop the file here'
                : 'Drag & drop a file here, or click to select'
              }
            </p>
            <p className="text-xs text-gray-500 mt-1">
              PDF, JPG, PNG up to 5MB • OCR processing enabled
            </p>
          </div>
        )}
      </div>
    );
  };


  const currentProduct = productTypes.find(p => p.value === watchedValues.product_type);

  return (
    <>
      <SkipLink />
      <ConfirmationModal />
      <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8" role="main" aria-label="Loan application form">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Loan Application
          </h1>
          <p className="text-gray-600">
            Complete the form below to apply for your loan
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const IconComponent = step.icon;
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    isCompleted
                      ? 'bg-green-500 border-green-500 text-white'
                      : isActive
                      ? 'bg-zinduka-navy border-zinduka-navy text-white'
                      : 'bg-white border-gray-300 text-gray-400'
                  }`}>
                    {isCompleted ? (
                      <CheckCircleIcon className="w-6 h-6" />
                    ) : (
                      <IconComponent className="w-5 h-5" />
                    )}
                  </div>
                  <div className="ml-3 hidden sm:block">
                    <div className={`text-sm font-medium ${
                      isActive || isCompleted ? 'text-gray-900' : 'text-gray-500'
                    }`}>
                      {step.title}
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`hidden sm:block w-16 h-0.5 ml-4 ${
                      isCompleted ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleSubmit(onSubmit)} aria-label="Loan application form">
            {/* Step 1: Personal Information */}
            {currentStep === 1 && (
              <fieldset className="space-y-6">
                <legend className="text-xl font-semibold text-gray-900 mb-4">
                  Personal Information
                </legend>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <AccessibleFormField
                    label="Full Name"
                    required
                    error={errors.full_name?.message}
                    hint="Enter your full legal name as it appears on your ID"
                  >
                    <input
                      type="text"
                      {...register('full_name', {
                        required: 'Full name is required',
                        minLength: { value: 2, message: 'Name must be at least 2 characters' }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                      placeholder="Enter your full name"
                      aria-describedby={errors.full_name ? 'full_name-error' : 'full_name-hint'}
                    />
                  </AccessibleFormField>
                  
                  <AccessibleFormField
                    label="Email Address"
                    required
                    error={errors.email?.message}
                    hint="We'll use this to send you application updates"
                  >
                    <input
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                      placeholder="Enter your email"
                      aria-describedby={errors.email ? 'email-error' : 'email-hint'}
                    />
                  </AccessibleFormField>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      {...register('phone', {
                        required: 'Phone number is required',
                        pattern: {
                          value: /^[+]?[0-9]{10,15}$/,
                          message: 'Invalid phone number'
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                      placeholder="e.g., +254712345678"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID Number *
                    </label>
                    <input
                      type="text"
                      {...register('id_number', {
                        required: 'ID number is required',
                        minLength: { value: 6, message: 'ID number must be at least 6 characters' }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                      placeholder="Enter your ID number"
                    />
                    {errors.id_number && (
                      <p className="mt-1 text-sm text-red-600">{errors.id_number.message}</p>
                    )}
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date of Birth *
                    </label>
                    <input
                      type="date"
                      {...register('date_of_birth', {
                        required: 'Date of birth is required',
                        validate: (value) => {
                          const age = new Date().getFullYear() - new Date(value).getFullYear();
                          return age >= 18 || 'You must be at least 18 years old';
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                    />
                    {errors.date_of_birth && (
                      <p className="mt-1 text-sm text-red-600">{errors.date_of_birth.message}</p>
                    )}
                  </div>
                </div>
              </fieldset>
            )}

            {/* Step 2: Loan Details */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Loan Details
                </h2>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Type *
                  </label>
                  <select
                    {...register('product_type', { required: 'Product type is required' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                  >
                    {productTypes.map(product => (
                      <option key={product.value} value={product.value}>
                        {product.label}
                      </option>
                    ))}
                  </select>
                  {errors.product_type && (
                    <p className="mt-1 text-sm text-red-600">{errors.product_type.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Loan Amount ($) *
                  </label>
                  {currentProduct && (
                    <p className="text-sm text-gray-500 mb-2">
                      Range: ${currentProduct.minAmount.toLocaleString()} - ${currentProduct.maxAmount.toLocaleString()}
                    </p>
                  )}
                  <input
                    type="number"
                    {...register('loan_amount', {
                      required: 'Loan amount is required',
                      min: {
                        value: currentProduct?.minAmount || 1,
                        message: `Minimum amount is $${currentProduct?.minAmount?.toLocaleString()}`
                      },
                      max: {
                        value: currentProduct?.maxAmount || 1000000,
                        message: `Maximum amount is $${currentProduct?.maxAmount?.toLocaleString()}`
                      }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                    placeholder="Enter loan amount"
                  />
                  {errors.loan_amount && (
                    <p className="mt-1 text-sm text-red-600">{errors.loan_amount.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Loan Purpose *
                  </label>
                  <textarea
                    {...register('loan_purpose', {
                      required: 'Loan purpose is required',
                      minLength: { value: 10, message: 'Please provide more details (at least 10 characters)' }
                    })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                    placeholder="Describe what you'll use the loan for"
                  />
                  {errors.loan_purpose && (
                    <p className="mt-1 text-sm text-red-600">{errors.loan_purpose.message}</p>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Employment & Income */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Employment & Income
                </h2>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employment Type *
                  </label>
                  <select
                    {...register('employment_type', { required: 'Employment type is required' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                  >
                    <option value="employed">Employed</option>
                    <option value="self_employed">Self Employed</option>
                    <option value="business_owner">Business Owner</option>
                    <option value="freelancer">Freelancer</option>
                  </select>
                  {errors.employment_type && (
                    <p className="mt-1 text-sm text-red-600">{errors.employment_type.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employer/Business Name *
                  </label>
                  <input
                    type="text"
                    {...register('employer_name', {
                      required: 'Employer/Business name is required',
                      minLength: { value: 2, message: 'Name must be at least 2 characters' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                    placeholder="Enter employer or business name"
                  />
                  {errors.employer_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.employer_name.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Monthly Income ($) *
                  </label>
                  <input
                    type="number"
                    {...register('monthly_income', {
                      required: 'Monthly income is required',
                      min: { value: 1000, message: 'Minimum income is $1,000' }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                    placeholder="Enter your monthly income"
                  />
                  {errors.monthly_income && (
                    <p className="mt-1 text-sm text-red-600">{errors.monthly_income.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Do you have existing loans? *
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="no"
                        {...register('existing_loans', { required: 'Please select an option' })}
                        className="mr-2"
                      />
                      <span>No, I don't have any existing loans</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="yes"
                        {...register('existing_loans', { required: 'Please select an option' })}
                        className="mr-2"
                      />
                      <span>Yes, I have existing loans</span>
                    </label>
                  </div>
                  {errors.existing_loans && (
                    <p className="mt-1 text-sm text-red-600">{errors.existing_loans.message}</p>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Document Upload */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Document Upload
                </h2>
                
                <div className="bg-zinduka-gold bg-opacity-10 border border-zinduka-gold rounded-md p-4 mb-6">
                  <div className="flex items-start">
                    <ExclamationTriangleIcon className="w-5 h-5 text-zinduka-navy mt-0.5 mr-2" />
                    <div className="text-sm text-zinduka-navy">
                      <p className="font-medium mb-1">Document Requirements:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>All documents must be clear and readable</li>
                        <li>Accepted formats: PDF, JPG, PNG</li>
                        <li>Maximum file size: 5MB per document</li>
                        <li>Documents should be recent (within 3 months)</li>
                      </ul>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {requiredDocuments.map(doc => (
                    <DocumentUpload
                      key={doc.type}
                      docType={doc.type}
                      label={doc.label}
                      required={doc.required}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Step 5: Review & Submit */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Review Your Application
                </h2>
                
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
                  <div className="flex items-start">
                    <CheckCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 mr-2" />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">Please review your information carefully:</p>
                      <p>Once submitted, you will not be able to modify your application. Make sure all details are correct.</p>
                    </div>
                  </div>
                </div>

                {/* Personal Information Review */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <UserIcon className="w-5 h-5 mr-2 text-zinduka-navy" />
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">Full Name:</span>
                      <p className="text-gray-900">{watchedValues.full_name || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Email:</span>
                      <p className="text-gray-900">{watchedValues.email || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Phone:</span>
                      <p className="text-gray-900">{watchedValues.phone || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">ID Number:</span>
                      <p className="text-gray-900">{watchedValues.id_number || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Date of Birth:</span>
                      <p className="text-gray-900">{watchedValues.date_of_birth || 'Not provided'}</p>
                    </div>
                  </div>
                </div>

                {/* Loan Details Review */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <BanknotesIcon className="w-5 h-5 mr-2 text-zinduka-navy" />
                    Loan Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">Product Type:</span>
                      <p className="text-gray-900">
                        {productTypes.find(p => p.value === watchedValues.product_type)?.label || 'Not selected'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Loan Amount:</span>
                      <p className="text-gray-900">
                        {watchedValues.loan_amount ? `$${parseInt(watchedValues.loan_amount).toLocaleString()}` : 'Not provided'}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <span className="text-sm font-medium text-gray-600">Loan Purpose:</span>
                      <p className="text-gray-900">{watchedValues.loan_purpose || 'Not provided'}</p>
                    </div>
                  </div>
                </div>

                {/* Employment & Income Review */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <DocumentTextIcon className="w-5 h-5 mr-2 text-zinduka-navy" />
                    Employment & Income
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">Employment Type:</span>
                      <p className="text-gray-900">
                        {watchedValues.employment_type === 'employed' ? 'Employed' : 
                         watchedValues.employment_type === 'self_employed' ? 'Self Employed' : 
                         watchedValues.employment_type === 'business_owner' ? 'Business Owner' : 'Not selected'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Employer Name:</span>
                      <p className="text-gray-900">{watchedValues.employer_name || 'Not provided'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Monthly Income:</span>
                      <p className="text-gray-900">
                        {watchedValues.monthly_income ? `$${parseInt(watchedValues.monthly_income).toLocaleString()}` : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Existing Loans:</span>
                      <p className="text-gray-900">
                        {watchedValues.existing_loans === 'yes' ? 'Yes' : watchedValues.existing_loans === 'no' ? 'No' : 'Not selected'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Documents Review */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                    <CloudArrowUpIcon className="w-5 h-5 mr-2 text-zinduka-navy" />
                    Uploaded Documents
                  </h3>
                  <div className="space-y-3">
                    {requiredDocuments.map(doc => {
                      const isUploaded = uploadedFiles[doc.type];
                      return (
                        <div key={doc.type} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                          <span className="text-sm font-medium text-gray-600">{doc.label}:</span>
                          <div className="flex items-center">
                            {isUploaded ? (
                              <>
                                <CheckCircleIcon className="w-4 h-4 text-green-500 mr-2" />
                                <span className="text-sm text-green-600">{uploadedFiles[doc.type].name}</span>
                              </>
                            ) : (
                              <span className="text-sm text-red-600">
                                {doc.required ? 'Required - Not uploaded' : 'Optional - Not uploaded'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6 border-t border-gray-200 mt-8" role="group" aria-label="Form navigation">
              <AccessibleButton
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
                variant={currentStep === 1 ? 'disabled' : 'secondary'}
                ariaLabel={`Go to previous step: ${currentStep > 1 ? steps[currentStep - 2]?.title : 'None'}`}
              >
                Previous
              </AccessibleButton>
              
              {currentStep < steps.length ? (
                <AccessibleButton
                  type="button"
                  onClick={nextStep}
                  variant="primary"
                  ariaLabel={`Go to next step: ${steps[currentStep]?.title}`}
                >
                  {currentStep === steps.length - 1 ? 'Review Application' : 'Next'}
                </AccessibleButton>
              ) : (
                <AccessibleButton
                  type="submit"
                  disabled={isSubmitting}
                  loading={isSubmitting}
                  variant="success"
                  ariaLabel="Submit your loan application"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Application'}
                </AccessibleButton>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
    </>
  );
};

export default ApplicationForm;