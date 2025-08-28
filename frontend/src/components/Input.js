import React, { forwardRef } from 'react';

const getInputClasses = (variant, size, error, className) => {
  const baseClasses = 'flex w-full rounded-md border transition-colors duration-200 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  
  const variantClasses = {
    default: error 
      ? 'border-red-300 bg-white text-gray-900 focus:border-red-500 focus:ring-red-500'
      : 'border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-blue-500',
    filled: error
      ? 'border-red-300 bg-gray-50 text-gray-900 focus:border-red-500 focus:ring-red-500 focus:bg-white'
      : 'border-gray-300 bg-gray-50 text-gray-900 focus:border-blue-500 focus:ring-blue-500 focus:bg-white'
  };
  
  const sizeClasses = {
    sm: 'h-8 px-3 py-1 text-sm',
    default: 'h-10 px-3 py-2 text-sm',
    lg: 'h-12 px-4 py-3 text-base'
  };
  
  const classes = [
    baseClasses,
    variantClasses[variant] || variantClasses.default,
    sizeClasses[size] || sizeClasses.default,
    className || ''
  ].filter(Boolean).join(' ');
  
  return classes;
};

const Input = forwardRef(({ 
  className, 
  variant = 'default', 
  size = 'default',
  error = false,
  type = 'text',
  ...props 
}, ref) => {
  return (
    <input
      type={type}
      className={getInputClasses(variant, size, error, className)}
      ref={ref}
      {...props}
    />
  );
});

Input.displayName = 'Input';

export default Input;