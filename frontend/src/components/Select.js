import React, { forwardRef } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

const getSelectClasses = (variant, size, error, className) => {
  const baseClasses = 'flex w-full appearance-none rounded-md border bg-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  
  const variantClasses = {
    default: error 
      ? 'border-red-300 text-gray-900 focus:border-red-500 focus:ring-red-500'
      : 'border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500',
    filled: error
      ? 'border-red-300 bg-gray-50 text-gray-900 focus:border-red-500 focus:ring-red-500 focus:bg-white'
      : 'border-gray-300 bg-gray-50 text-gray-900 focus:border-blue-500 focus:ring-blue-500 focus:bg-white'
  };
  
  const sizeClasses = {
    sm: 'h-8 px-3 py-1 text-sm pr-8',
    default: 'h-10 px-3 py-2 text-sm pr-10',
    lg: 'h-12 px-4 py-3 text-base pr-12'
  };
  
  const classes = [
    baseClasses,
    variantClasses[variant] || variantClasses.default,
    sizeClasses[size] || sizeClasses.default,
    className || ''
  ].filter(Boolean).join(' ');
  
  return classes;
};

const Select = forwardRef(({ 
  className, 
  variant = 'default', 
  size = 'default',
  error = false,
  children,
  placeholder,
  ...props 
}, ref) => {
  const iconSizeClasses = {
    sm: 'h-3 w-3 right-2',
    default: 'h-4 w-4 right-3',
    lg: 'h-5 w-5 right-4'
  };

  return (
    <div className="relative">
      <select
        className={getSelectClasses(variant, size, error, className)}
        ref={ref}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDownIcon 
        className={`absolute top-1/2 transform -translate-y-1/2 pointer-events-none text-gray-400 ${
          iconSizeClasses[size] || iconSizeClasses.default
        }`}
      />
    </div>
  );
});

Select.displayName = 'Select';

export default Select;