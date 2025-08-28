import React, { forwardRef } from 'react';

const getBadgeClasses = (variant, size, className) => {
  const baseClasses = 'inline-flex items-center rounded-full border font-medium transition-colors duration-200';
  
  const variantClasses = {
    default: 'border-gray-200 bg-gray-100 text-gray-800',
    secondary: 'border-gray-200 bg-gray-50 text-gray-600',
    destructive: 'border-red-200 bg-red-100 text-red-800',
    success: 'border-green-200 bg-green-100 text-green-800',
    warning: 'border-yellow-200 bg-yellow-100 text-yellow-800',
    info: 'border-blue-200 bg-blue-100 text-blue-800',
    primary: 'border-blue-200 bg-blue-600 text-white',
    outline: 'border-gray-300 bg-transparent text-gray-700'
  };
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    default: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm'
  };
  
  const classes = [
    baseClasses,
    variantClasses[variant] || variantClasses.default,
    sizeClasses[size] || sizeClasses.default,
    className || ''
  ].filter(Boolean).join(' ');
  
  return classes;
};

const Badge = forwardRef(({ 
  className, 
  variant = 'default', 
  size = 'default',
  children,
  ...props 
}, ref) => {
  return (
    <span
      className={getBadgeClasses(variant, size, className)}
      ref={ref}
      {...props}
    >
      {children}
    </span>
  );
});

Badge.displayName = 'Badge';

export default Badge;