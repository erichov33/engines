const { getSupabase } = require('../config/supabase');

// Custom error class for application-specific errors
class AppError extends Error {
  constructor(message, statusCode, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Validation error handler
function handleValidationError(error) {
  const errors = error.array ? error.array() : [error];
  const message = errors.map(err => err.msg || err.message).join(', ');
  
  return new AppError(message, 400, 'VALIDATION_ERROR');
}

// Database error handler
function handleDatabaseError(error) {
  console.error('Database error:', error);
  
  // SQLite specific errors
  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return new AppError('Resource already exists', 409, 'DUPLICATE_RESOURCE');
  }
  
  if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return new AppError('Referenced resource not found', 400, 'INVALID_REFERENCE');
  }
  
  if (error.code === 'SQLITE_CONSTRAINT_NOTNULL') {
    return new AppError('Required field is missing', 400, 'MISSING_REQUIRED_FIELD');
  }
  
  // Generic database error
  return new AppError('Database operation failed', 500, 'DATABASE_ERROR');
}

// JWT error handler
function handleJWTError(error) {
  if (error.name === 'JsonWebTokenError') {
    return new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
  
  if (error.name === 'TokenExpiredError') {
    return new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }
  
  return new AppError('Authentication failed', 401, 'AUTH_FAILED');
}

// File upload error handler
function handleMulterError(error) {
  if (error.code === 'LIMIT_FILE_SIZE') {
    return new AppError('File too large', 400, 'FILE_TOO_LARGE');
  }
  
  if (error.code === 'LIMIT_FILE_COUNT') {
    return new AppError('Too many files', 400, 'TOO_MANY_FILES');
  }
  
  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return new AppError('Unexpected file field', 400, 'UNEXPECTED_FILE');
  }
  
  return new AppError('File upload failed', 400, 'UPLOAD_FAILED');
}

// Log error to database
async function logError(error, req) {
  try {
    // Temporarily disabled database logging
    // const supabase = getSupabase();
    
    const errorDetails = {
      message: error.message,
      stack: error.stack,
      statusCode: error.statusCode,
      code: error.code,
      url: req.originalUrl,
      method: req.method,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      userId: req.user ? req.user.id : null,
      body: req.method !== 'GET' ? req.body : undefined,
      params: req.params,
      query: req.query
    };
    
    // Log to console instead of database for now
    console.error('Server Error:', errorDetails);
    
    // const { error: insertError } = await supabase
    //   .from('logs')
    //   .insert({
    //     user_id: errorDetails.userId,
    //     action: 'ERROR',
    //     details: JSON.stringify(errorDetails),
    //     ip_address: errorDetails.ip,
    //     user_agent: errorDetails.userAgent
    //   });
    // 
    // if (insertError) {
    //   console.error('Failed to log error to database:', insertError);
    // }
  } catch (err) {
    console.error('Failed to log error to database:', err);
  }
}

// Send error response
function sendErrorResponse(error, req, res) {
  const { statusCode = 500, message, code } = error;
  
  // Log error details
  if (statusCode >= 500) {
    console.error('Server Error:', {
      message: error.message,
      stack: error.stack,
      url: req.originalUrl,
      method: req.method,
      user: req.user ? req.user.id : 'anonymous'
    });
    
    logError(error, req);
  }
  
  // Prepare error response
  const errorResponse = {
    error: message,
    code: code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method
  };
  
  // Add stack trace in development
  if (process.env.NODE_ENV === 'development' && error.stack) {
    errorResponse.stack = error.stack;
  }
  
  // Add request ID if available
  if (req.id) {
    errorResponse.requestId = req.id;
  }
  
  res.status(statusCode).json(errorResponse);
}

// Main error handling middleware
function errorHandler(error, req, res, next) {
  let err = error;
  
  // Handle different types of errors
  if (error.name === 'ValidationError' || error.array) {
    err = handleValidationError(error);
  } else if (error.code && error.code.startsWith('SQLITE_')) {
    err = handleDatabaseError(error);
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    err = handleJWTError(error);
  } else if (error.code && error.code.startsWith('LIMIT_')) {
    err = handleMulterError(error);
  } else if (!error.isOperational) {
    // Convert unknown errors to AppError
    err = new AppError(
      process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
      500,
      'INTERNAL_ERROR'
    );
  }
  
  sendErrorResponse(err, req, res);
}

// Async error wrapper
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// 404 handler
function notFoundHandler(req, res, next) {
  const error = new AppError(
    `Route ${req.originalUrl} not found`,
    404,
    'ROUTE_NOT_FOUND'
  );
  next(error);
}

module.exports = {
  AppError,
  errorHandler,
  asyncHandler,
  notFoundHandler,
  handleValidationError,
  handleDatabaseError,
  handleJWTError,
  handleMulterError
};