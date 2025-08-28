import React, { memo, useState, useEffect } from 'react';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { ButtonSpinner } from './LoadingSpinner';

// Enhanced input field with validation feedback
export const ValidatedInput = memo(({ 
  label,
  type = 'text',
  value = '',
  onChange,
  onBlur,
  placeholder = '',
  required = false,
  validation = null,
  error = '',
  success = '',
  hint = '',
  disabled = false,
  className = '',
  inputClassName = '',
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const hasError = error || localError;
  const hasSuccess = success && !hasError;
  const isPassword = type === 'password';

  const handleBlur = async (e) => {
    setIsFocused(false);
    
    if (validation && value) {
      setIsValidating(true);
      try {
        const result = await validation(value);
        if (result !== true) {
          setLocalError(result || 'Invalid input');
        } else {
          setLocalError('');
        }
      } catch (err) {
        setLocalError('Validation failed');
      } finally {
        setIsValidating(false);
      }
    }
    
    onBlur?.(e);
  };

  const handleChange = (e) => {
    if (localError) setLocalError('');
    onChange?.(e);
  };

  const getInputClasses = () => {
    const baseClasses = `
      block w-full px-3 py-2 border rounded-md shadow-sm
      placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-0
      transition-all duration-200 ease-in-out
      ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}
    `;

    if (hasError) {
      return `${baseClasses} border-red-300 text-red-900 focus:ring-red-500 focus:border-red-500`;
    }
    
    if (hasSuccess) {
      return `${baseClasses} border-green-300 text-green-900 focus:ring-green-500 focus:border-green-500`;
    }
    
    if (isFocused) {
      return `${baseClasses} border-zinduka-navy focus:ring-zinduka-navy focus:border-zinduka-navy`;
    }
    
    return `${baseClasses} border-gray-300 focus:ring-zinduka-navy focus:border-zinduka-navy`;
  };

  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        <input
          type={isPassword && showPassword ? 'text' : type}
          value={value}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={`${getInputClasses()} ${isPassword ? 'pr-10' : ''} ${inputClassName}`}
          {...props}
        />
        
        {/* Password toggle */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            {showPassword ? (
              <EyeSlashIcon className="w-5 h-5" />
            ) : (
              <EyeIcon className="w-5 h-5" />
            )}
          </button>
        )}
        
        {/* Validation spinner */}
        {isValidating && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <ButtonSpinner className="w-4 h-4 text-gray-400" />
          </div>
        )}
        
        {/* Success icon */}
        {hasSuccess && !isValidating && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <CheckCircleIcon className="w-5 h-5 text-green-500" />
          </div>
        )}
        
        {/* Error icon */}
        {hasError && !isValidating && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <ExclamationCircleIcon className="w-5 h-5 text-red-500" />
          </div>
        )}
      </div>
      
      {/* Feedback messages */}
      <div className="min-h-[1.25rem]">
        {hasError && (
          <p className="text-sm text-red-600 flex items-center space-x-1">
            <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
            <span>{hasError}</span>
          </p>
        )}
        
        {hasSuccess && (
          <p className="text-sm text-green-600 flex items-center space-x-1">
            <CheckCircleIcon className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </p>
        )}
        
        {hint && !hasError && !hasSuccess && (
          <p className="text-sm text-gray-500 flex items-center space-x-1">
            <InformationCircleIcon className="w-4 h-4 flex-shrink-0" />
            <span>{hint}</span>
          </p>
        )}
      </div>
    </div>
  );
});

// Form section with validation summary
export const FormSection = memo(({ 
  title,
  description,
  children,
  errors = [],
  className = ''
}) => {
  return (
    <div className={`space-y-6 ${className}`}>
      {(title || description) && (
        <div className="border-b border-gray-200 pb-4">
          {title && (
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          )}
          {description && (
            <p className="mt-1 text-sm text-gray-600">{description}</p>
          )}
        </div>
      )}
      
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <ExclamationCircleIcon className="w-5 h-5 text-red-400 flex-shrink-0" />
            <div className="ml-3">
              <h4 className="text-sm font-medium text-red-800">
                Please correct the following errors:
              </h4>
              <ul className="mt-2 text-sm text-red-700 list-disc list-inside space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
});

// Progress indicator for multi-step forms
export const FormProgress = memo(({ 
  steps = [],
  currentStep = 0,
  completedSteps = [],
  className = ''
}) => {
  return (
    <div className={`${className}`}>
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(index);
          const isCurrent = index === currentStep;
          const isUpcoming = index > currentStep;
          
          return (
            <div key={index} className="flex items-center">
              {/* Step circle */}
              <div className={`
                flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-200
                ${isCompleted 
                  ? 'bg-green-500 border-green-500 text-white' 
                  : isCurrent 
                    ? 'bg-zinduka-navy border-zinduka-navy text-white'
                    : 'bg-white border-gray-300 text-gray-500'
                }
              `}>
                {isCompleted ? (
                  <CheckCircleIcon className="w-5 h-5" />
                ) : (
                  <span className="text-sm font-medium">{index + 1}</span>
                )}
              </div>
              
              {/* Step label */}
              <div className="ml-3">
                <p className={`text-sm font-medium ${
                  isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  {step.title}
                </p>
                {step.description && (
                  <p className="text-xs text-gray-500">{step.description}</p>
                )}
              </div>
              
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className={`
                  flex-1 h-0.5 mx-4 transition-all duration-200
                  ${isCompleted ? 'bg-green-500' : 'bg-gray-300'}
                `} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

// Inline validation message
export const InlineValidation = memo(({ 
  type = 'error',
  message = '',
  isVisible = true,
  className = ''
}) => {
  if (!isVisible || !message) return null;

  const getTypeConfig = () => {
    switch (type) {
      case 'success':
        return {
          icon: <CheckCircleIcon className="w-4 h-4" />,
          textColor: 'text-green-600',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200'
        };
      case 'warning':
        return {
          icon: <ExclamationCircleIcon className="w-4 h-4" />,
          textColor: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200'
        };
      case 'info':
        return {
          icon: <InformationCircleIcon className="w-4 h-4" />,
          textColor: 'text-blue-600',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200'
        };
      default:
        return {
          icon: <ExclamationCircleIcon className="w-4 h-4" />,
          textColor: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200'
        };
    }
  };

  const config = getTypeConfig();

  return (
    <div className={`
      flex items-center space-x-2 p-3 rounded-md border
      ${config.bgColor} ${config.borderColor} ${className}
    `}>
      <div className={config.textColor}>
        {config.icon}
      </div>
      <p className={`text-sm ${config.textColor}`}>
        {message}
      </p>
    </div>
  );
});

// Real-time validation hook
export const useFormValidation = (initialValues = {}, validationRules = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isValidating, setIsValidating] = useState({});

  const validateField = async (fieldName, value) => {
    const rule = validationRules[fieldName];
    if (!rule) return true;

    setIsValidating(prev => ({ ...prev, [fieldName]: true }));

    try {
      const result = await rule(value, values);
      setErrors(prev => ({ ...prev, [fieldName]: result === true ? '' : result }));
      return result === true;
    } catch (error) {
      setErrors(prev => ({ ...prev, [fieldName]: 'Validation failed' }));
      return false;
    } finally {
      setIsValidating(prev => ({ ...prev, [fieldName]: false }));
    }
  };

  const handleChange = (fieldName, value) => {
    setValues(prev => ({ ...prev, [fieldName]: value }));
    if (touched[fieldName]) {
      validateField(fieldName, value);
    }
  };

  const handleBlur = (fieldName) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
    validateField(fieldName, values[fieldName]);
  };

  const validateAll = async () => {
    const fieldNames = Object.keys(validationRules);
    const validationPromises = fieldNames.map(fieldName => 
      validateField(fieldName, values[fieldName])
    );
    
    const results = await Promise.all(validationPromises);
    return results.every(result => result === true);
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsValidating({});
  };

  return {
    values,
    errors,
    touched,
    isValidating,
    handleChange,
    handleBlur,
    validateField,
    validateAll,
    reset,
    isValid: Object.keys(errors).length === 0 || Object.values(errors).every(error => !error)
  };
};

export default {
  ValidatedInput,
  FormSection,
  FormProgress,
  InlineValidation,
  useFormValidation
};