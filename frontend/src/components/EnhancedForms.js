import React, { memo, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  EyeIcon,
  EyeSlashIcon,
  CheckIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

// Enhanced Input with animations and validation
export const EnhancedInput = memo(({ 
  type = 'text',
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  onFocus,
  error,
  success,
  disabled = false,
  required = false,
  icon,
  rightIcon,
  className = '',
  inputClassName = '',
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef(null);

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const hasValue = value && value.length > 0;
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  const getInputStyles = () => {
    let styles = `
      w-full px-4 py-3 rounded-lg border transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-1
      ${icon ? 'pl-12' : ''}
      ${rightIcon || isPassword ? 'pr-12' : ''}
      ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}
    `;

    if (error) {
      styles += ' border-red-300 focus:border-red-500 focus:ring-red-200';
    } else if (success) {
      styles += ' border-green-300 focus:border-green-500 focus:ring-green-200';
    } else {
      styles += ' border-gray-300 focus:border-zinduka-navy focus:ring-blue-200';
    }

    return styles;
  };

  return (
    <div className={`relative ${className}`}>
      {/* Label */}
      {label && (
        <motion.label
          className={`
            absolute left-4 transition-all duration-200 pointer-events-none
            ${isFocused || hasValue 
              ? 'top-2 text-xs text-gray-600 bg-white px-1 -translate-y-1/2' 
              : 'top-1/2 text-sm text-gray-500 -translate-y-1/2'
            }
            ${error ? 'text-red-600' : ''}
            ${success ? 'text-green-600' : ''}
          `}
          initial={false}
          animate={{
            top: isFocused || hasValue ? '0px' : '50%',
            fontSize: isFocused || hasValue ? '0.75rem' : '0.875rem',
            color: error ? '#dc2626' : success ? '#059669' : isFocused ? '#1e40af' : '#6b7280'
          }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </motion.label>
      )}

      {/* Input Container */}
      <div className="relative">
        {/* Left Icon */}
        {icon && (
          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}

        {/* Input Field */}
        <motion.input
          ref={inputRef}
          type={inputType}
          value={value}
          onChange={onChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={!label ? placeholder : ''}
          className={`${getInputStyles()} ${inputClassName}`}
          whileFocus={{ scale: 1.01 }}
          transition={{ duration: 0.1, ease: 'easeOut' }}
          {...props}
        />

        {/* Right Icons */}
        <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
          {/* Success/Error Icons */}
          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
              >
                <CheckIcon className="w-5 h-5 text-green-500" />
              </motion.div>
            )}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
              >
                <ExclamationTriangleIcon className="w-5 h-5 text-red-500" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Password Toggle */}
          {isPassword && (
            <motion.button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              {showPassword ? (
                <EyeSlashIcon className="w-5 h-5" />
              ) : (
                <EyeIcon className="w-5 h-5" />
              )}
            </motion.button>
          )}

          {/* Custom Right Icon */}
          {rightIcon && !isPassword && (
            <div className="text-gray-400">
              {rightIcon}
            </div>
          )}
        </div>
      </div>

      {/* Error/Success Message */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-2"
          >
            <p className={`text-sm ${
              error ? 'text-red-600' : 'text-green-600'
            }`}>
              {error || success}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// Enhanced Search Input
export const EnhancedSearchInput = memo(({ 
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
  showClearButton = true,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
        
        <motion.input
          type="text"
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={`
            w-full pl-10 pr-10 py-3 rounded-lg border border-gray-300
            focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-zinduka-navy
            transition-all duration-200 bg-white
          `}
          whileFocus={{ scale: 1.01 }}
          transition={{ duration: 0.1, ease: 'easeOut' }}
          {...props}
        />
        
        {/* Clear Button */}
        <AnimatePresence>
          {showClearButton && value && (
            <motion.button
              type="button"
              onClick={onClear}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <XMarkIcon className="w-5 h-5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});

// Enhanced Select with animations
export const EnhancedSelect = memo(({ 
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  success,
  disabled = false,
  required = false,
  className = '',
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const selectRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false);
        setIsFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(option => option.value === value);
  const hasValue = value !== undefined && value !== null && value !== '';

  const getSelectStyles = () => {
    let styles = `
      w-full px-4 py-3 rounded-lg border transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-1 cursor-pointer
      ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white hover:border-gray-400'}
    `;

    if (error) {
      styles += ' border-red-300 focus:border-red-500 focus:ring-red-200';
    } else if (success) {
      styles += ' border-green-300 focus:border-green-500 focus:ring-green-200';
    } else {
      styles += ' border-gray-300 focus:border-zinduka-navy focus:ring-blue-200';
    }

    return styles;
  };

  return (
    <div className={`relative ${className}`} ref={selectRef}>
      {/* Label */}
      {label && (
        <motion.label
          className={`
            absolute left-4 transition-all duration-200 pointer-events-none z-10
            ${isFocused || hasValue || isOpen
              ? 'top-2 text-xs text-gray-600 bg-white px-1 -translate-y-1/2' 
              : 'top-1/2 text-sm text-gray-500 -translate-y-1/2'
            }
            ${error ? 'text-red-600' : ''}
            ${success ? 'text-green-600' : ''}
          `}
          initial={false}
          animate={{
            top: isFocused || hasValue || isOpen ? '0px' : '50%',
            fontSize: isFocused || hasValue || isOpen ? '0.75rem' : '0.875rem',
            color: error ? '#dc2626' : success ? '#059669' : isFocused ? '#1e40af' : '#6b7280'
          }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </motion.label>
      )}

      {/* Select Button */}
      <motion.div
        className={getSelectStyles()}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onFocus={() => setIsFocused(true)}
        tabIndex={disabled ? -1 : 0}
        whileHover={!disabled ? { scale: 1.01 } : {}}
        transition={{ duration: 0.1, ease: 'easeOut' }}
      >
        <div className="flex items-center justify-between">
          <span className={hasValue ? 'text-gray-900' : 'text-gray-500'}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <motion.svg
            className="w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </motion.svg>
        </div>
      </motion.div>

      {/* Dropdown Options */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {options.map((option, index) => (
              <motion.div
                key={option.value}
                className={`
                  px-4 py-3 cursor-pointer transition-colors duration-150
                  ${value === option.value 
                    ? 'bg-zinduka-navy text-white' 
                    : 'text-gray-900 hover:bg-gray-50'
                  }
                  ${index === 0 ? 'rounded-t-lg' : ''}
                  ${index === options.length - 1 ? 'rounded-b-lg' : ''}
                `}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                  setIsFocused(false);
                }}
                whileHover={{ backgroundColor: value === option.value ? undefined : '#f9fafb' }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.1, delay: index * 0.05 }}
              >
                {option.label}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error/Success Message */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-2"
          >
            <p className={`text-sm ${
              error ? 'text-red-600' : 'text-green-600'
            }`}>
              {error || success}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// Enhanced Textarea
export const EnhancedTextarea = memo(({ 
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  onFocus,
  error,
  success,
  disabled = false,
  required = false,
  rows = 4,
  maxLength,
  className = '',
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef(null);

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const hasValue = value && value.length > 0;
  const characterCount = value ? value.length : 0;

  const getTextareaStyles = () => {
    let styles = `
      w-full px-4 py-3 rounded-lg border transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-1 resize-none
      ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}
    `;

    if (error) {
      styles += ' border-red-300 focus:border-red-500 focus:ring-red-200';
    } else if (success) {
      styles += ' border-green-300 focus:border-green-500 focus:ring-green-200';
    } else {
      styles += ' border-gray-300 focus:border-zinduka-navy focus:ring-blue-200';
    }

    return styles;
  };

  return (
    <div className={`relative ${className}`}>
      {/* Label */}
      {label && (
        <motion.label
          className={`
            absolute left-4 transition-all duration-200 pointer-events-none z-10
            ${isFocused || hasValue 
              ? 'top-2 text-xs text-gray-600 bg-white px-1 -translate-y-1/2' 
              : 'top-6 text-sm text-gray-500'
            }
            ${error ? 'text-red-600' : ''}
            ${success ? 'text-green-600' : ''}
          `}
          initial={false}
          animate={{
            top: isFocused || hasValue ? '0px' : '24px',
            fontSize: isFocused || hasValue ? '0.75rem' : '0.875rem',
            color: error ? '#dc2626' : success ? '#059669' : isFocused ? '#1e40af' : '#6b7280'
          }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </motion.label>
      )}

      {/* Textarea */}
      <motion.textarea
        ref={textareaRef}
        value={value}
        onChange={onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        disabled={disabled}
        placeholder={!label ? placeholder : ''}
        rows={rows}
        maxLength={maxLength}
        className={getTextareaStyles()}
        whileFocus={{ scale: 1.01 }}
        transition={{ duration: 0.1, ease: 'easeOut' }}
        {...props}
      />

      {/* Character Count */}
      {maxLength && (
        <div className="flex justify-end mt-1">
          <span className={`text-xs ${
            characterCount > maxLength * 0.9 ? 'text-red-500' : 'text-gray-500'
          }`}>
            {characterCount}/{maxLength}
          </span>
        </div>
      )}

      {/* Error/Success Message */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-2"
          >
            <p className={`text-sm ${
              error ? 'text-red-600' : 'text-green-600'
            }`}>
              {error || success}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

EnhancedInput.displayName = 'EnhancedInput';
EnhancedSearchInput.displayName = 'EnhancedSearchInput';
EnhancedSelect.displayName = 'EnhancedSelect';
EnhancedTextarea.displayName = 'EnhancedTextarea';

export default {
  EnhancedInput,
  EnhancedSearchInput,
  EnhancedSelect,
  EnhancedTextarea
};