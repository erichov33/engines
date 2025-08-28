import React from 'react';

const SkeletonLoader = ({ 
  type = 'text', 
  width = 'full', 
  height = 'auto',
  className = '',
  count = 1,
  animated = true
}) => {
  const baseClasses = `bg-gray-200 rounded ${animated ? 'animate-pulse' : ''}`;
  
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
        case 'auto': return type === 'text' ? 'h-4' : 'h-8';
        case 'small': return 'h-4';
        case 'medium': return 'h-8';
        case 'large': return 'h-12';
        default: return h;
      }
    }
    return `h-${h}`;
  };

  const renderSkeleton = (index) => {
    const classes = `${baseClasses} ${getWidthClass(width)} ${getHeightClass(height)} ${className}`;
    
    switch (type) {
      case 'circle':
        return <div key={index} className={`${baseClasses} rounded-full ${getWidthClass(width)} ${getHeightClass(width)} ${className}`} />;
      
      case 'card':
        return (
          <div key={index} className={`${baseClasses} p-4 space-y-3 ${className}`}>
            <div className="h-4 bg-gray-300 rounded w-3/4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-300 rounded"></div>
              <div className="h-3 bg-gray-300 rounded w-5/6"></div>
            </div>
            <div className="flex space-x-2">
              <div className="h-6 bg-gray-300 rounded w-16"></div>
              <div className="h-6 bg-gray-300 rounded w-20"></div>
            </div>
          </div>
        );
      
      case 'table-row':
        return (
          <div key={index} className={`flex space-x-4 p-4 ${className}`}>
            <div className="h-4 bg-gray-200 rounded w-8 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-12 animate-pulse"></div>
          </div>
        );
      
      case 'avatar':
        return <div key={index} className={`${baseClasses} rounded-full w-10 h-10 ${className}`} />;
      
      case 'button':
        return <div key={index} className={`${baseClasses} h-10 w-24 ${className}`} />;
      
      default: // text
        return <div key={index} className={classes} />;
    }
  };

  if (count === 1) {
    return renderSkeleton(0);
  }

  return (
    <div className="space-y-2">
      {Array.from({ length: count }, (_, index) => renderSkeleton(index))}
    </div>
  );
};

// Predefined skeleton components for common use cases
export const TableRowSkeleton = ({ count = 5 }) => (
  <SkeletonLoader type="table-row" count={count} />
);

export const CardSkeleton = ({ count = 3 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: count }, (_, index) => (
      <SkeletonLoader key={index} type="card" />
    ))}
  </div>
);

export const TextSkeleton = ({ lines = 3 }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }, (_, index) => (
      <SkeletonLoader 
        key={index} 
        type="text" 
        width={index === lines - 1 ? 'half' : 'full'} 
      />
    ))}
  </div>
);

export default SkeletonLoader;