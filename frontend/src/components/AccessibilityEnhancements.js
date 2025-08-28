import React, { memo, useRef, useEffect, useState, useCallback } from 'react';
import {
  XMarkIcon
} from '@heroicons/react/24/outline';

// Enhanced button with proper ARIA attributes and keyboard navigation
export const AccessibleButton = memo(({ 
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  ariaLabel,
  ariaDescribedBy,
  ariaExpanded,
  ariaControls,
  className = '',
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-zinduka-navy text-white hover:bg-zinduka-navy-dark focus:ring-zinduka-gold disabled:bg-gray-300',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-500 disabled:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-red-300',
    ghost: 'text-gray-700 hover:bg-gray-100 focus:ring-gray-500'
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };
  
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
});

// Enhanced form field with proper labeling and ARIA attributes
export const AccessibleFormField = memo(({ 
  label,
  children,
  error,
  hint,
  required = false,
  className = ''
}) => {
  const fieldId = useRef(`field-${Math.random().toString(36).substr(2, 9)}`);
  const errorId = useRef(`error-${Math.random().toString(36).substr(2, 9)}`);
  const hintId = useRef(`hint-${Math.random().toString(36).substr(2, 9)}`);
  
  const describedBy = [
    error ? errorId.current : null,
    hint ? hintId.current : null
  ].filter(Boolean).join(' ');
  
  return (
    <div className={`space-y-1 ${className}`}>
      <label 
        htmlFor={fieldId.current}
        className="block text-sm font-medium text-gray-700"
      >
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">*</span>
        )}
      </label>
      
      {React.cloneElement(children, {
        id: fieldId.current,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? 'true' : 'false',
        'aria-required': required
      })}
      
      {hint && (
        <p id={hintId.current} className="text-sm text-gray-500">
          {hint}
        </p>
      )}
      
      {error && (
        <p id={errorId.current} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});

// Enhanced dropdown with keyboard navigation
export const AccessibleDropdown = memo(({ 
  trigger,
  children,
  isOpen,
  onToggle,
  onClose,
  placement = 'bottom-start',
  className = ''
}) => {
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  
  const menuItems = React.Children.toArray(children).filter(child => 
    React.isValidElement(child) && child.type === AccessibleDropdownItem
  );
  
  const handleKeyDown = useCallback((e) => {
    if (!isOpen) return;
    
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => 
          prev < menuItems.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => 
          prev > 0 ? prev - 1 : menuItems.length - 1
        );
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0) {
          const focusedItem = menuItems[focusedIndex];
          focusedItem.props.onClick?.();
        }
        break;
      default:
        // Handle first letter navigation or other keys
        break;
    }
  }, [isOpen, onClose, menuItems, focusedIndex]);
  
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);
  
  useEffect(() => {
    if (isOpen) {
      setFocusedIndex(-1);
    }
  }, [isOpen]);
  
  return (
    <div className={`relative ${className}`}>
      {React.cloneElement(trigger, {
        ref: triggerRef,
        onClick: onToggle,
        'aria-expanded': isOpen,
        'aria-haspopup': 'menu'
      })}
      
      {isOpen && (
        <div
          ref={dropdownRef}
          role="menu"
          className="absolute z-50 mt-1 bg-white rounded-md shadow-lg border border-gray-200 py-1 min-w-48"
          style={{
            top: placement.includes('top') ? 'auto' : '100%',
            bottom: placement.includes('top') ? '100%' : 'auto',
            left: placement.includes('end') ? 'auto' : '0',
            right: placement.includes('end') ? '0' : 'auto'
          }}
        >
          {menuItems.map((item, index) => 
            React.cloneElement(item, {
              key: index,
              isFocused: index === focusedIndex,
              onMouseEnter: () => setFocusedIndex(index)
            })
          )}
        </div>
      )}
    </div>
  );
});

// Dropdown item component
export const AccessibleDropdownItem = memo(({ 
  children,
  onClick,
  disabled = false,
  isFocused = false,
  onMouseEnter,
  className = ''
}) => {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={onMouseEnter}
      className={`w-full text-left px-4 py-2 text-sm transition-colors ${
        isFocused ? 'bg-gray-100 text-gray-900' : 'text-gray-700'
      } hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
});

// Enhanced modal with focus management
export const AccessibleModal = memo(({ 
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  className = ''
}) => {
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);
  
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };
  
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
      modalRef.current?.focus();
    } else {
      previousFocusRef.current?.focus();
    }
  }, [isOpen]);
  
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);
  
  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }, [onClose]);
  
  if (!isOpen) return null;
  
  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div 
        className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0"
        onClick={handleBackdropClick}
      >
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
        
        <div
          ref={modalRef}
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className={`inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:w-full ${sizes[size]} ${className}`}
        >
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex items-start justify-between mb-4">
              <h3 id="modal-title" className="text-lg font-medium text-gray-900">
                {title}
              </h3>
              <button
                onClick={onClose}
                className="rounded-md text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-zinduka-gold"
                aria-label="Close modal"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
});

// Skip link for keyboard navigation
export const SkipLink = memo(({ href = '#main-content', children = 'Skip to main content' }) => {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-zinduka-navy text-white px-4 py-2 rounded-md z-50 focus:outline-none focus:ring-2 focus:ring-zinduka-gold"
    >
      {children}
    </a>
  );
});

// Screen reader only text
export const ScreenReaderOnly = memo(({ children }) => {
  return (
    <span className="sr-only">
      {children}
    </span>
  );
});

// Enhanced table with proper ARIA attributes
export const AccessibleTable = memo(({ 
  caption,
  headers,
  children,
  className = ''
}) => {
  return (
    <div className="overflow-x-auto">
      <table className={`min-w-full divide-y divide-gray-200 ${className}`}>
        {caption && (
          <caption className="sr-only">
            {caption}
          </caption>
        )}
        <thead className="bg-gray-50">
          <tr>
            {headers.map((header, index) => (
              <th
                key={index}
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {children}
        </tbody>
      </table>
    </div>
  );
});

// Enhanced status indicator with proper ARIA attributes
export const AccessibleStatusBadge = memo(({ 
  status,
  variant = 'default',
  size = 'md',
  className = ''
}) => {
  const variants = {
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    error: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-blue-100 text-blue-800 border-blue-200',
    default: 'bg-gray-100 text-gray-800 border-gray-200'
  };
  
  const sizes = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-2.5 py-0.5 text-sm',
    lg: 'px-3 py-1 text-base'
  };
  
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variants[variant]} ${sizes[size]} ${className}`}
      role="status"
      aria-label={`Status: ${status}`}
    >
      {status}
    </span>
  );
});

// Focus trap utility
export const FocusTrap = memo(({ children, active = true }) => {
  const trapRef = useRef(null);
  
  useEffect(() => {
    if (!active) return;
    
    const focusableElements = trapRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (!focusableElements?.length) return;
    
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    const handleTabKey = (e) => {
      if (e.key !== 'Tab') return;
      
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };
    
    document.addEventListener('keydown', handleTabKey);
    firstElement.focus();
    
    return () => {
      document.removeEventListener('keydown', handleTabKey);
    };
  }, [active]);
  
  return (
    <div ref={trapRef}>
      {children}
    </div>
  );
});

const AccessibilityEnhancements = {
  AccessibleButton,
  AccessibleFormField,
  AccessibleDropdown,
  AccessibleDropdownItem,
  AccessibleModal,
  SkipLink,
  ScreenReaderOnly,
  AccessibleTable,
  AccessibleStatusBadge,
  FocusTrap
};

export default AccessibilityEnhancements;