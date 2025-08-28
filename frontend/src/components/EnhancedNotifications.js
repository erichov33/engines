import React, { memo, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  ExclamationCircleIcon
} from '@heroicons/react/24/outline';
import { ButtonSpinner } from './LoadingSpinner';
import Button from './Button';

// Enhanced notification with action buttons and progress
export const ActionNotification = memo(({ 
  type = 'info',
  title,
  message,
  actions = [],
  progress = null,
  onDismiss,
  autoClose = true,
  duration = 5000,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (!autoClose || duration <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 100) {
          setIsVisible(false);
          setTimeout(() => onDismiss?.(), 300);
          return 0;
        }
        return prev - 100;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [autoClose, duration, onDismiss]);

  const getNotificationIcon = () => {
    const iconClasses = "w-6 h-6";
    
    switch (type) {
      case 'success':
        return <CheckCircleIcon className={`${iconClasses} text-green-500`} />;
      case 'error':
        return <XCircleIcon className={`${iconClasses} text-red-500`} />;
      case 'warning':
        return <ExclamationTriangleIcon className={`${iconClasses} text-yellow-500`} />;
      case 'loading':
        return <ButtonSpinner className="w-6 h-6 text-zinduka-navy" />;
      default:
        return <InformationCircleIcon className={`${iconClasses} text-zinduka-navy`} />;
    }
  };

  const getNotificationStyles = () => {
    const baseClasses = "border-l-4 bg-white shadow-lg";
    
    switch (type) {
      case 'success':
        return `${baseClasses} border-green-500`;
      case 'error':
        return `${baseClasses} border-red-500`;
      case 'warning':
        return `${baseClasses} border-yellow-500`;
      case 'loading':
        return `${baseClasses} border-zinduka-navy`;
      default:
        return `${baseClasses} border-zinduka-navy`;
    }
  };

  if (!isVisible) return null;

  return (
    <motion.div
      className={`
        ${getNotificationStyles()}
        rounded-md p-4 max-w-md w-full
        ${className}
      `}
      initial={{ opacity: 0, x: 300, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 300, scale: 0.9 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      whileHover={{ scale: 1.02, y: -2 }}
      layout
    >
      <div className="flex items-start">
          <div className="flex-shrink-0">
            {getNotificationIcon()}
          </div>
        
        <div className="ml-3 flex-1">
          {title && (
            <h4 className="text-sm font-medium text-gray-900 mb-1">
              {title}
            </h4>
          )}
          <p className="text-sm text-gray-700">
            {message}
          </p>
          
          {/* Progress bar for loading notifications */}
          {progress !== null && (
            <div className="mt-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-gray-500">Progress</span>
                <span className="text-xs text-gray-500">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div 
                  className="bg-zinduka-navy h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
          
          {/* Action buttons */}
          {actions.length > 0 && (
            <div className="mt-3 flex space-x-2">
              {actions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || 'outline'}
                  size="sm"
                  onClick={action.onClick}
                  disabled={action.disabled}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        
        {type !== 'loading' && (
          <div className="ml-4 flex-shrink-0">
            <button
              onClick={() => {
                setIsVisible(false);
                setTimeout(() => onDismiss?.(), 300);
              }}
              className="inline-flex text-gray-400 hover:text-gray-600 focus:outline-none focus:text-gray-600 transition-colors duration-200"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
      
      {/* Auto-close progress bar */}
      {autoClose && duration > 0 && type !== 'loading' && (
        <div className="mt-3 w-full bg-gray-200 rounded-full h-0.5 overflow-hidden">
          <motion.div 
            className="bg-current h-0.5 rounded-full"
            initial={{ width: '100%' }}
            animate={{ width: `${(timeLeft / duration) * 100}%` }}
            transition={{ duration: 0.1, ease: 'linear' }}
          />
        </div>
      )}
    </motion.div>
  );
});

// Confirmation dialog component
export const ConfirmationDialog = memo(({ 
  isOpen = false,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  onConfirm,
  onCancel,
  isLoading = false,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
    } else {
      const timer = setTimeout(() => setIsVisible(false), 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          icon: <ExclamationCircleIcon className="w-6 h-6 text-red-600" />,
          confirmButton: 'destructive'
        };
      case 'warning':
        return {
          icon: <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600" />,
          confirmButton: 'warning'
        };
      default:
        return {
          icon: <InformationCircleIcon className="w-6 h-6 text-zinduka-navy" />,
          confirmButton: 'primary'
        };
    }
  };

  const variantStyles = getVariantStyles();

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${className}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeInOut' }}
        >
          {/* Backdrop */}
          <motion.div 
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={onCancel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
      
          {/* Dialog */}
          <motion.div
            className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4"
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            {variantStyles.icon}
            <h3 className="text-lg font-medium text-gray-900">
              {title}
            </h3>
          </div>
          
          <p className="text-sm text-gray-600 mb-6">
            {message}
          </p>
          
          <div className="flex space-x-3 justify-end">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              {cancelText}
            </Button>
            <Button
              variant={variantStyles.confirmButton}
              onClick={onConfirm}
              disabled={isLoading}
              className="min-w-[80px]"
            >
              {isLoading ? (
                <ButtonSpinner className="w-4 h-4" />
              ) : (
                confirmText
              )}
            </Button>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

// Status indicator component
export const StatusIndicator = memo(({ 
  status = 'idle',
  message = '',
  showIcon = true,
  size = 'sm',
  className = ''
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'loading':
        return {
          icon: <ArrowPathIcon className="animate-spin" />,
          color: 'text-zinduka-navy',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200'
        };
      case 'success':
        return {
          icon: <CheckCircleIcon />,
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200'
        };
      case 'error':
        return {
          icon: <XCircleIcon />,
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200'
        };
      case 'warning':
        return {
          icon: <ExclamationTriangleIcon />,
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200'
        };
      default:
        return {
          icon: <InformationCircleIcon />,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200'
        };
    }
  };

  const config = getStatusConfig();
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <motion.div
      className={`
        inline-flex items-center space-x-2 px-3 py-2 rounded-md border
        ${config.bgColor} ${config.borderColor} ${className}
      `}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      whileHover={{ scale: 1.05 }}
    >
      {showIcon && (
        <div className={`${sizeClasses[size]} ${config.color}`}>
          {config.icon}
        </div>
      )}
      {message && (
        <span className={`text-sm font-medium ${config.color}`}>
          {message}
        </span>
      )}
    </motion.div>
  );
});

// Floating action feedback
export const FloatingFeedback = memo(({ 
  isVisible = false,
  type = 'success',
  message = '',
  duration = 2000,
  position = 'bottom-center',
  onHide,
  className = ''
}) => {
  const [show, setShow] = useState(false);

  const handleHide = useCallback(() => {
    onHide?.();
  }, [onHide]);

  useEffect(() => {
    if (isVisible) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        setTimeout(handleHide, 300);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, handleHide]);

  const getPositionClasses = () => {
    switch (position) {
      case 'top-center':
        return 'top-4 left-1/2 transform -translate-x-1/2';
      case 'bottom-center':
        return 'bottom-4 left-1/2 transform -translate-x-1/2';
      case 'top-right':
        return 'top-4 right-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      default:
        return 'bottom-4 left-1/2 transform -translate-x-1/2';
    }
  };

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return 'bg-green-600 text-white';
      case 'error':
        return 'bg-red-600 text-white';
      case 'warning':
        return 'bg-yellow-600 text-white';
      default:
        return 'bg-zinduka-navy text-white';
    }
  };

  if (!isVisible && !show) return null;

  return (
    <AnimatePresence>
      {(isVisible || show) && (
        <motion.div
          className={`
            fixed z-50 px-4 py-2 rounded-lg shadow-lg
            ${getPositionClasses()}
            ${getTypeStyles()}
            ${className}
          `}
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
      <div className="flex items-center space-x-2">
        {type === 'success' && <CheckCircleIcon className="w-5 h-5" />}
        {type === 'error' && <XCircleIcon className="w-5 h-5" />}
        {type === 'warning' && <ExclamationTriangleIcon className="w-5 h-5" />}
        <span className="text-sm font-medium">{message}</span>
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

const EnhancedNotifications = {
  ActionNotification,
  ConfirmationDialog,
  StatusIndicator,
  FloatingFeedback
};

export default EnhancedNotifications;