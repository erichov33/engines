const jwt = require('jsonwebtoken');
const { getSupabase } = require('../config/supabase');

// Middleware to authenticate JWT tokens
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'TOKEN_REQUIRED'
    });
  }

  // Demo mode - accept demo token
  if (token === 'demo-jwt-token-for-development' && process.env.NODE_ENV !== 'production') {
    req.user = {
      id: 1,
      email: 'demo@example.com',
      name: 'Demo User',
      role: 'admin'
    };
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', async (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Invalid or expired token',
        code: 'TOKEN_INVALID'
      });
    }

    try {
      // For tests, use the decoded token data directly
      if (process.env.NODE_ENV === 'test' || process.env.DB_PATH?.includes(':memory:')) {
        req.user = user;
        return next();
      }

      // For production, verify user still exists in database
      const supabase = getSupabase();
      const { data: dbUser, error } = await supabase
        .from('users')
        .select('id, email, name, role')
        .eq('id', user.id)
        .single();

      if (error || !dbUser) {
        return res.status(403).json({ 
          error: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      req.user = dbUser;
      next();
    } catch (error) {
      console.error('Database error in authenticateToken:', error);
      return res.status(500).json({ 
        error: 'Authentication service error',
        code: 'AUTH_SERVICE_ERROR'
      });
    }
  });
  
  // Original bypassed authentication code (commented out)
  /*
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'TOKEN_MISSING'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Invalid or expired token',
        code: 'TOKEN_INVALID'
      });
    }

    // Verify user still exists in database
    const supabase = getSupabaseClient();
    supabase
      .from('users')
      .select('id, email, name, role')
      .eq('id', user.id)
      .single()
      .then(({ data: dbUser, error }) => {
        if (error) {
          console.error('Database error during auth:', error);
          return res.status(500).json({ 
            error: 'Authentication error',
            code: 'AUTH_DB_ERROR'
          });
        }

        if (!dbUser) {
          return res.status(403).json({ 
            error: 'User no longer exists',
            code: 'USER_NOT_FOUND'
          });
        }

        req.user = dbUser;
        next();
      });
  });
  */
}

// Middleware to check if user has required role
function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    const userRoles = Array.isArray(roles) ? roles : [roles];
    
    if (!userRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required: userRoles,
        current: req.user.role
      });
    }

    next();
  };
}

// Middleware for optional authentication (doesn't fail if no token)
async function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', async (err, user) => {
    if (err) {
      req.user = null;
      return next();
    }

    try {
      // Verify user still exists in database
      const supabase = getSupabase();
      const { data: dbUser, error } = await supabase
        .from('users')
        .select('id, email, name, role')
        .eq('id', user.id)
        .single();

      if (error || !dbUser) {
        req.user = null;
      } else {
        req.user = dbUser;
      }
      next();
    } catch (error) {
      console.error('Database error in optionalAuth:', error);
      req.user = null;
      next();
    }
  });
}

// Generate JWT token
function generateToken(user) {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role
  };

  return jwt.sign(
    payload,
    process.env.JWT_SECRET || 'fallback_secret',
    { 
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      issuer: 'zinduka-mvp',
      audience: 'zinduka-staff'
    }
  );
}

// Verify and decode token without middleware
function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
  } catch (error) {
    return null;
  }
}

// Middleware to log user actions
function logUserAction(action) {
  return async (req, res, next) => {
    try {
      const supabase = getSupabase();
      const userId = req.user ? req.user.id : null;
      const applicationId = req.params.id || req.body.applicationId || null;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent');
      
      const details = {
        method: req.method,
        url: req.originalUrl,
        body: req.method !== 'GET' ? req.body : undefined,
        params: req.params,
        query: req.query
      };

      const { error } = await supabase
        .from('logs')
        .insert({
          application_id: applicationId,
          user_id: userId,
          action: action,
          details: JSON.stringify(details),
          ip_address: ipAddress,
          user_agent: userAgent
        });

      if (error) {
        console.error('Error logging user action:', error);
      }
    } catch (err) {
      console.error('Error logging user action:', err);
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
  optionalAuth,
  generateToken,
  verifyToken,
  logUserAction
};