const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { getSupabase } = require('../config/supabase');
const { generateToken, authenticateToken, logUserAction } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { auditLogger, AUDIT_ACTIONS, LOG_LEVELS } = require('../middleware/auditLogger');

const router = express.Router();

// Login validation rules
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

// Register validation rules (for creating new staff)
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters with uppercase, lowercase, and number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'staff'])
    .withMessage('Role must be either admin or staff')
];

// POST /api/auth/login - Staff login
router.post('/login', loginValidation, logUserAction('LOGIN_ATTEMPT'), asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
  }

  const { email, password } = req.body;
  const supabase = getSupabaseClient();

  // Find user by email
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (userError && userError.code !== 'PGRST116') {
    throw new AppError('Database error', 500, 'DATABASE_ERROR');
  }

  if (!user) {
    // Log failed login attempt
    await auditLogger.log({
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      level: LOG_LEVELS.WARNING,
      description: `Failed login attempt for email: ${email} - User not found`,
      req,
      details: { email, reason: 'user_not_found' }
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    // Log failed login attempt
    await auditLogger.log({
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      level: LOG_LEVELS.WARNING,
      description: `Failed login attempt for user: ${user.name} (${email}) - Invalid password`,
      user,
      req,
      details: { email, reason: 'invalid_password' }
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Generate JWT token
  const token = generateToken(user);

  // Log successful login
  await auditLogger.log({
    action: AUDIT_ACTIONS.LOGIN,
    level: LOG_LEVELS.SUCCESS,
    description: `Successful login for user: ${user.name} (${email})`,
    user,
    req,
    details: { email: user.email, role: user.role }
  });

  // Also log to existing logs table for backward compatibility
  await supabase
    .from('logs')
    .insert({
      user_id: user.id,
      action: 'LOGIN_SUCCESS',
      details: JSON.stringify({ email: user.email, loginTime: new Date().toISOString() }),
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.get('User-Agent')
    });

  // Return user data and token (exclude password)
  const { password: _, ...userWithoutPassword } = user;
  
  res.json({
    message: 'Login successful',
    user: userWithoutPassword,
    token,
    expiresIn: '24h'
  });
}));

// POST /api/auth/logout - Staff logout
router.post('/logout', authenticateToken, logUserAction('LOGOUT'), asyncHandler(async (req, res) => {
  // Log successful logout
  await auditLogger.log({
    action: AUDIT_ACTIONS.LOGOUT,
    level: LOG_LEVELS.INFO,
    description: `User logged out: ${req.user.name} (${req.user.email})`,
    user: req.user,
    req,
    details: { email: req.user.email, role: req.user.role }
  });
  
  // In a more sophisticated setup, you might maintain a blacklist of tokens
  // For now, we'll just log the logout action
  
  res.json({
    message: 'Logout successful'
  });
}));

// GET /api/auth/me - Get current user info (demo mode - returns mock user)
router.get('/me', asyncHandler(async (req, res) => {
  // Return mock user for demo mode
  const mockUser = {
    id: 1,
    email: 'demo@example.com',
    name: 'Demo User',
    role: 'admin',
    created_at: new Date().toISOString()
  };

  res.json({
    user: mockUser
  });
}));

// POST /api/auth/register - Create new staff user (demo mode - no auth required)
router.post('/register', 
  registerValidation, 
  logUserAction('CREATE_USER'),
  asyncHandler(async (req, res) => {
    // Demo mode - no admin check required

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    const { email, password, name, role = 'staff' } = req.body;
    const supabase = getSupabase();

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw new AppError('Database error', 500, 'DATABASE_ERROR');
    }

    if (existingUser) {
      throw new AppError('User with this email already exists', 409, 'USER_EXISTS');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create new user
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        email,
        password: hashedPassword,
        name,
        role
      })
      .select('id, email, name, role, created_at')
      .single();

    if (insertError) {
      throw new AppError('Failed to create user', 500, 'DATABASE_ERROR');
    }

    res.status(201).json({
      message: 'User created successfully',
      user: newUser
    });
  })
);

// PUT /api/auth/change-password - Change user password (demo mode)
router.put('/change-password',
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('New password must be at least 8 characters with uppercase, lowercase, and number')
  ],
  logUserAction('CHANGE_PASSWORD'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    const { currentPassword, newPassword } = req.body;
    const supabase = getSupabase();

    // Get current user with password
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (userError) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    const { error: updateError } = await supabase
      .from('users')
      .update({ 
        password: hashedNewPassword,
        updated_at: new Date().toISOString()
      })
      .eq('id', req.user.id);

    if (updateError) {
      throw new AppError('Failed to update password', 500, 'DATABASE_ERROR');
    }

    res.json({
      message: 'Password changed successfully'
    });
  })
);

// GET /api/auth/users - Get all users (demo mode - no auth required)
router.get('/users', 
  asyncHandler(async (req, res) => {
    // Demo mode - return users without auth check
    const supabase = getSupabase();
    
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, name, role, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (usersError) {
      throw new AppError('Failed to fetch users', 500, 'DATABASE_ERROR');
    }

    res.json({
      users,
      total: users.length
    });
  })
);

module.exports = router;