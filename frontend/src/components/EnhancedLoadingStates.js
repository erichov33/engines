import React, { memo, useState, useEffect } from 'react';
import { ButtonSpinner } from './LoadingSpinner';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

// Enhanced loading spinner with progress and status
export const ProgressSpinner = memo(({ 
  progress = 0, 
  status = 'loading', 
  message = 'Loading...', 
  size = 'md',
  showProgress = false,
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      default: return 'text-zinduka-navy';
    }
  };

  const getStatusIcon = () => {
    const iconClass = `${sizeClasses[size]} ${getStatusColor()}`;
    switch (status) {
      case 'success':
        return <CheckCircleIcon className={iconClass} />;
      case 'error':
        return <XCircleIcon className={iconClass} />;
      case 'warning':
        return <ExclamationTriangleIcon className={iconClass} />;
      default:
        return (
          <div className={`${sizeClasses[size]} ${getStatusColor()} animate-spin`}>
            <svg className="w-full h-full" fill="none" viewBox="0 0 24 24">
              <circle 
                className="opacity-25" 
                cx="12" 
                cy="12" 
                r="10" 
                stroke="currentColor" 
                strokeWidth="4"
              />
              <path 
                className="opacity-75" 
                fill="currentColor" 
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        );
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center space-y-4 ${className}`}>
      <div className="relative">
        {getStatusIcon()}
        
        {/* Progress ring overlay */}
        {showProgress && status === 'loading' && (
          <div className="absolute inset-0">
            <svg className={`${sizeClasses[size]} transform -rotate-90`} viewBox="0 0 24 24">
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-gray-200"
              />
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 10}`}
                strokeDashoffset={`${2 * Math.PI * 10 * (1 - progress / 100)}`}
                className={getStatusColor()}
                style={{ transition: 'stroke-dashoffset 0.3s ease' }}
              />
            </svg>
          </div>
        )}
      </div>
      
      <div className="text-center">
        <div className={`${textSizeClasses[size]} font-medium ${getStatusColor()}`}>
          {message}
        </div>
        {showProgress && (
          <div className={`${textSizeClasses[size]} text-gray-500 mt-1`}>
            {progress}%
          </div>
        )}
      </div>
    </div>
  );
});

// Enhanced skeleton loader with shimmer effect
export const ShimmerSkeleton = memo(({ 
  width = 'full', 
  height = 'auto', 
  className = '',
  rounded = 'md'
}) => {
  const getWidthClass = (w) => {
    if (typeof w === 'string') {
      switch (w) {
        case 'full': return 'w-full';
        case 'half': return 'w-1/2';
        case 'quarter': return 'w-1/4';
        case 'third': return 'w-1/3';
        default: return w;
      }
    }
    return `w-${w}`;
  };

  const getHeightClass = (h) => {
    if (typeof h === 'string') {
      switch (h) {
        case 'auto': return 'h-4';
        case 'small': return 'h-4';
        case 'medium': return 'h-8';
        case 'large': return 'h-12';
        default: return h;
      }
    }
    return `h-${h}`;
  };

  const getRoundedClass = (r) => {
    switch (r) {
      case 'none': return 'rounded-none';
      case 'sm': return 'rounded-sm';
      case 'md': return 'rounded-md';
      case 'lg': return 'rounded-lg';
      case 'xl': return 'rounded-xl';
      case 'full': return 'rounded-full';
      default: return 'rounded-md';
    }
  };

  return (
    <div 
      className={`
        ${getWidthClass(width)} 
        ${getHeightClass(height)} 
        ${getRoundedClass(rounded)}
        bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 
        animate-shimmer bg-[length:200%_100%]
        ${className}
      `}
    />
  );
});

// Loading state for data tables
export const TableLoadingState = memo(({ 
  columns = 6, 
  rows = 5, 
  showHeader = true,
  className = '' 
}) => {
  return (
    <div className={`animate-pulse ${className}`}>
      {showHeader && (
        <div className="grid gap-4 mb-4 p-4 bg-gray-50 rounded-t-lg" 
             style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, i) => (
            <ShimmerSkeleton key={i} height="small" width="3/4" />
          ))}
        </div>
      )}
      
      <div className="space-y-3 p-4">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} 
               className="grid gap-4" 
               style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
            {Array.from({ length: columns }).map((_, colIndex) => (
              <ShimmerSkeleton 
                key={colIndex} 
                height="small" 
                width={colIndex === 0 ? 'quarter' : colIndex === columns - 1 ? 'half' : 'full'} 
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

// Loading state for cards/grid layouts
export const CardGridLoadingState = memo(({ 
  count = 6, 
  columns = 3,
  className = '' 
}) => {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <div className="flex items-center space-x-3">
            <ShimmerSkeleton width="12" height="12" rounded="full" />
            <div className="flex-1 space-y-2">
              <ShimmerSkeleton width="3/4" height="small" />
              <ShimmerSkeleton width="1/2" height="small" />
            </div>
          </div>
          
          <div className="space-y-3">
            <ShimmerSkeleton width="full" height="medium" />
            <ShimmerSkeleton width="5/6" height="small" />
            <ShimmerSkeleton width="4/6" height="small" />
          </div>
          
          <div className="flex space-x-2 pt-2">
            <ShimmerSkeleton width="20" height="8" rounded="md" />
            <ShimmerSkeleton width="24" height="8" rounded="md" />
          </div>
        </div>
      ))}
    </div>
  );
});

// Inline loading state for buttons
export const ButtonLoadingState = memo(({ 
  isLoading = false, 
  children, 
  loadingText = 'Loading...', 
  className = '',
  ...props 
}) => {
  return (
    <button 
      className={`inline-flex items-center justify-center space-x-2 ${className}`}
      disabled={isLoading}
      {...props}
    >
      {isLoading && <ButtonSpinner className="w-4 h-4" />}
      <span>{isLoading ? loadingText : children}</span>
    </button>
  );
});

// Progress bar component
export const ProgressBar = memo(({ 
  progress = 0, 
  showLabel = true, 
  label = '', 
  variant = 'default',
  size = 'md',
  className = '' 
}) => {
  const variants = {
    default: 'bg-zinduka-navy',
    success: 'bg-green-600',
    warning: 'bg-yellow-600',
    error: 'bg-red-600'
  };

  const sizes = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3'
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">
            {label}
          </span>
          <span className="text-sm text-gray-500">
            {Math.round(progress)}%
          </span>
        </div>
      )}
      
      <div className={`w-full bg-gray-200 rounded-full ${sizes[size]}`}>
        <div 
          className={`${variants[variant]} ${sizes[size]} rounded-full transition-all duration-300 ease-out`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
});

// Multi-step loading indicator
export const StepLoadingIndicator = memo(({ 
  steps = [], 
  currentStep = 0, 
  className = '' 
}) => {
  return (
    <div className={`flex items-center justify-center space-x-4 ${className}`}>
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        const isPending = index > currentStep;

        return (
          <div key={index} className="flex items-center space-x-2">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
              ${isCompleted ? 'bg-green-600 text-white' : 
                isCurrent ? 'bg-zinduka-navy text-white animate-pulse' : 
                'bg-gray-200 text-gray-500'}
            `}>
              {isCompleted ? (
                <CheckCircleIcon className="w-5 h-5" />
              ) : (
                index + 1
              )}
            </div>
            
            <span className={`
              text-sm font-medium
              ${isCompleted ? 'text-green-600' : 
                isCurrent ? 'text-zinduka-navy' : 
                'text-gray-500'}
            `}>
              {step}
            </span>
            
            {index < steps.length - 1 && (
              <div className={`
                w-8 h-0.5 mx-2
                ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}
              `} />
            )}
          </div>
        );
      })}
    </div>
  );
});

export default {
  ProgressSpinner,
  ShimmerSkeleton,
  TableLoadingState,
  CardGridLoadingState,
  ButtonLoadingState,
  ProgressBar,
  StepLoadingIndicator
};