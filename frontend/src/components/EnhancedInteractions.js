import React, { memo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Enhanced Button with micro-interactions
export const EnhancedButton = memo(({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  isLoading = false, 
  disabled = false,
  onClick,
  className = '',
  ...props 
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState([]);
  const buttonRef = useRef(null);

  const handleClick = (e) => {
    if (disabled || isLoading) return;
    
    // Create ripple effect
    const rect = buttonRef.current.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    
    const newRipple = {
      x,
      y,
      size,
      id: Date.now()
    };
    
    setRipples(prev => [...prev, newRipple]);
    
    // Remove ripple after animation
    setTimeout(() => {
      setRipples(prev => prev.filter(ripple => ripple.id !== newRipple.id));
    }, 600);
    
    onClick?.(e);
  };

  const variants = {
    primary: 'bg-gradient-to-r from-zinduka-navy to-zinduka-navy-light hover:from-zinduka-navy-dark hover:to-zinduka-navy text-white',
    secondary: 'bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 text-gray-800',
    success: 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white',
    danger: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white'
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <motion.button
      ref={buttonRef}
      className={`
        relative overflow-hidden rounded-xl font-semibold transition-all duration-200
        transform-gpu will-change-transform
        ${variants[variant]}
        ${sizes[size]}
        ${disabled || isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95'}
        ${className}
      `}
      whileTap={{ scale: disabled || isLoading ? 1 : 0.95 }}
      whileHover={{ scale: disabled || isLoading ? 1 : 1.02 }}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
      onClick={handleClick}
      disabled={disabled || isLoading}
      {...props}
    >
      {/* Ripple effects */}
      {ripples.map(ripple => (
        <motion.span
          key={ripple.id}
          className="absolute bg-white/30 rounded-full pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size
          }}
          initial={{ scale: 0, opacity: 1 }}
          animate={{ scale: 2, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      ))}
      
      {/* Button content */}
      <span className="relative z-10 flex items-center justify-center">
        {isLoading ? (
          <motion.div
            className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
        ) : (
          children
        )}
      </span>
      
      {/* Shine effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12"
        initial={{ x: '-100%' }}
        whileHover={{ x: '100%' }}
        transition={{ duration: 0.6, ease: 'easeInOut' }}
      />
    </motion.button>
  );
});

// Enhanced Card with hover effects
export const EnhancedCard = memo(({ 
  children, 
  className = '', 
  hoverable = true,
  ...props 
}) => {
  return (
    <motion.div
      className={`
        bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50
        shadow-lg transition-all duration-300
        ${hoverable ? 'hover:shadow-xl hover:border-zinduka-gold/30' : ''}
        ${className}
      `}
      whileHover={hoverable ? { 
        y: -4, 
        scale: 1.02,
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
      } : {}}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      {...props}
    >
      {children}
    </motion.div>
  );
});

// Enhanced Input with focus animations
export const EnhancedInput = memo(({ 
  label, 
  error, 
  icon: Icon,
  className = '',
  ...props 
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hasValue, setHasValue] = useState(false);

  useEffect(() => {
    setHasValue(!!props.value || !!props.defaultValue);
  }, [props.value, props.defaultValue]);

  return (
    <div className={`relative ${className}`}>
      {label && (
        <motion.label
          className={`
            absolute left-3 transition-all duration-200 pointer-events-none
            ${isFocused || hasValue 
              ? 'top-2 text-xs text-zinduka-navy font-medium' 
              : 'top-4 text-base text-gray-500'
            }
          `}
          animate={{
            y: isFocused || hasValue ? -8 : 0,
            scale: isFocused || hasValue ? 0.85 : 1,
            color: isFocused ? '#1e3a5f' : '#6b7280'
          }}
        >
          {label}
        </motion.label>
      )}
      
      <div className="relative">
        {Icon && (
          <Icon className={`
            absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 transition-colors duration-200
            ${isFocused ? 'text-zinduka-navy' : 'text-gray-400'}
          `} />
        )}
        
        <motion.input
          className={`
            w-full px-4 py-4 ${Icon ? 'pl-12' : ''} ${label ? 'pt-6' : ''}
            bg-white/50 border-2 rounded-xl transition-all duration-200
            focus:outline-none focus:bg-white
            ${error 
              ? 'border-red-300 focus:border-red-500' 
              : 'border-gray-200 focus:border-zinduka-navy'
            }
          `}
          whileFocus={{ scale: 1.02 }}
          onFocus={() => setIsFocused(true)}
          onBlur={(e) => {
            setIsFocused(false);
            setHasValue(!!e.target.value);
          }}
          onChange={(e) => {
            setHasValue(!!e.target.value);
            props.onChange?.(e);
          }}
          {...props}
        />
        
        {/* Focus ring */}
        <motion.div
          className="absolute inset-0 rounded-xl border-2 border-zinduka-gold pointer-events-none"
          initial={{ opacity: 0, scale: 1 }}
          animate={{ 
            opacity: isFocused ? 0.3 : 0,
            scale: isFocused ? 1.02 : 1
          }}
          transition={{ duration: 0.2 }}
        />
      </div>
      
      {error && (
        <motion.p
          className="mt-2 text-sm text-red-600"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {error}
        </motion.p>
      )}
    </div>
  );
});

// Enhanced Status Badge with pulse animation
export const EnhancedStatusBadge = memo(({ 
  status, 
  children, 
  className = '',
  animated = true 
}) => {
  const statusConfig = {
    pending: {
      bg: 'bg-yellow-100',
      text: 'text-yellow-800',
      border: 'border-yellow-200',
      pulse: 'bg-yellow-400'
    },
    approved: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      border: 'border-green-200',
      pulse: 'bg-green-400'
    },
    rejected: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      border: 'border-red-200',
      pulse: 'bg-red-400'
    },
    processing: {
      bg: 'bg-blue-100',
      text: 'text-blue-800',
      border: 'border-blue-200',
      pulse: 'bg-blue-400'
    }
  };

  const config = statusConfig[status] || statusConfig.pending;

  return (
    <motion.span
      className={`
        inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border
        ${config.bg} ${config.text} ${config.border}
        ${className}
      `}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {animated && status === 'processing' && (
        <motion.span
          className={`w-2 h-2 rounded-full mr-2 ${config.pulse}`}
          animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      {children}
    </motion.span>
  );
});

// Enhanced Loading Skeleton
export const EnhancedSkeleton = memo(({ 
  className = '', 
  variant = 'text',
  lines = 1,
  ...props 
}) => {
  const variants = {
    text: 'h-4 rounded',
    title: 'h-6 rounded',
    avatar: 'w-12 h-12 rounded-full',
    card: 'h-32 rounded-xl',
    button: 'h-10 rounded-lg'
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className={className}>
        {Array.from({ length: lines }).map((_, index) => (
          <motion.div
            key={index}
            className={`bg-gray-200 ${variants[variant]} mb-2 last:mb-0`}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity, 
              delay: index * 0.1,
              ease: 'easeInOut' 
            }}
            {...props}
          />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      className={`bg-gray-200 ${variants[variant]} ${className}`}
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      {...props}
    />
  );
});

EnhancedButton.displayName = 'EnhancedButton';
EnhancedCard.displayName = 'EnhancedCard';
EnhancedInput.displayName = 'EnhancedInput';
EnhancedStatusBadge.displayName = 'EnhancedStatusBadge';
EnhancedSkeleton.displayName = 'EnhancedSkeleton';

export default {
  EnhancedButton,
  EnhancedCard,
  EnhancedInput,
  EnhancedStatusBadge,
  EnhancedSkeleton
};