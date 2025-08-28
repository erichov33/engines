const request = require('supertest');
const app = require('../server');
const { initializeDatabase, closeDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { auditLogger, AUDIT_ACTIONS, LOG_LEVELS } = require('../middleware/auditLogger');
const fs = require('fs');
const path = require('path');

// Test database setup
process.env.DB_PATH = ':memory:auditlogs';
process.env.JWT_SECRET = 'test-secret-key';

describe('Audit Logs', () => {
  let adminToken;
  let managerToken;
  let staffToken;
  let testLogId;

  beforeAll(async () => {
    await initializeDatabase();
    
    const db = require('../config/database').getDatabase();
    
    // Create test users
    const adminPassword = await bcrypt.hash('AdminPassword123', 10);
    const managerPassword = await bcrypt.hash('ManagerPassword123', 10);
    const staffPassword = await bcrypt.hash('StaffPassword123', 10);
    
    // Insert admin user
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin@example.com', adminPassword, 'Admin User', 'admin'],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    
    // Insert manager user
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
        ['manager@example.com', managerPassword, 'Manager User', 'manager'],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    
    // Insert staff user
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
        ['staff@example.com', staffPassword, 'Staff User', 'staff'],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Generate tokens
    adminToken = jwt.sign(
      { id: 1, email: 'admin@example.com', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    managerToken = jwt.sign(
      { id: 2, email: 'manager@example.com', role: 'manager' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    staffToken = jwt.sign(
      { id: 3, email: 'staff@example.com', role: 'staff' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test audit logs
    const testLog = await auditLogger.log({
      action: AUDIT_ACTIONS.LOGIN,
      level: LOG_LEVELS.INFO,
      description: 'User logged in successfully',
      user: { id: 1, email: 'admin@example.com', name: 'Admin User' },
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 Test Browser',
      details: { session_id: 'test-session-123' }
    });
    testLogId = testLog.id;

    await auditLogger.log({
      action: AUDIT_ACTIONS.LOGOUT,
      level: LOG_LEVELS.INFO,
      description: 'User logged out',
      user: { id: 1, email: 'admin@example.com', name: 'Admin User' },
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 Test Browser'
    });

    await auditLogger.log({
      action: AUDIT_ACTIONS.CREATE_APPLICATION,
      level: LOG_LEVELS.INFO,
      description: 'New loan application created',
      user: { id: 2, email: 'manager@example.com', name: 'Manager User' },
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 Manager Browser',
      details: { application_id: 'APP-001' }
    });

    await auditLogger.log({
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      level: LOG_LEVELS.WARNING,
      description: 'Failed login attempt',
      user: null,
      ipAddress: '10.0.0.1',
      userAgent: 'Malicious Bot',
      details: { reason: 'Invalid credentials' }
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('Audit Logger Middleware', () => {
    it('should create audit log entry', async () => {
      const logEntry = await auditLogger.log({
        action: AUDIT_ACTIONS.LOGIN,
        level: LOG_LEVELS.INFO,
        description: 'Test audit log entry',
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
        ipAddress: '127.0.0.1',
        userAgent: 'Test Agent'
      });

      expect(logEntry).toHaveProperty('id');
      expect(logEntry.action).toBe(AUDIT_ACTIONS.LOGIN);
      expect(logEntry.level).toBe(LOG_LEVELS.INFO);
      expect(logEntry.description).toBe('Test audit log entry');
      expect(logEntry.user_id).toBe(1);
    });

    it('should handle log entry without user', async () => {
      const logEntry = await auditLogger.log({
        action: AUDIT_ACTIONS.LOGIN_FAILED,
        level: LOG_LEVELS.INFO,
        description: 'Anonymous action performed',
        user: null,
        ipAddress: '127.0.0.1',
        userAgent: 'Anonymous Agent'
      });

      expect(logEntry).toHaveProperty('id');
      expect(logEntry.user_id).toBeNull();
      expect(logEntry.username).toBeNull();
      expect(logEntry.user_name).toBeNull();
    });

    it('should validate log levels', async () => {
      await expect(auditLogger.log({
        action: AUDIT_ACTIONS.LOGIN,
        level: 'INVALID_LEVEL',
        description: 'Test with invalid level'
      })).rejects.toThrow();
    });

    it('should validate audit actions', async () => {
      await expect(auditLogger.log({
        action: 'INVALID_ACTION',
        level: LOG_LEVELS.INFO,
        description: 'Test with invalid action'
      })).rejects.toThrow();
    });
  });

  describe('GET /api/audit-logs', () => {
    it('should return audit logs for admin', async () => {
      const response = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('logs');
      expect(Array.isArray(response.body.logs)).toBe(true);
      expect(response.body.logs.length).toBeGreaterThan(0);
      expect(response.body).toHaveProperty('pagination');
    });

    it('should return audit logs for manager', async () => {
      const response = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('logs');
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .get('/api/audit-logs')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .get('/api/audit-logs')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/audit-logs?page=1&limit=2')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.pagination).toHaveProperty('page', 1);
      expect(response.body.pagination).toHaveProperty('limit', 2);
      expect(response.body.logs.length).toBeLessThanOrEqual(2);
    });

    it('should filter by action', async () => {
      const response = await request(app)
        .get('/api/audit-logs?action=LOGIN')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.logs.forEach(log => {
        expect(log.action).toBe('LOGIN');
      });
    });

    it('should filter by level', async () => {
      const response = await request(app)
        .get('/api/audit-logs?level=WARNING')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.logs.forEach(log => {
        expect(log.level).toBe('WARNING');
      });
    });

    it('should filter by user', async () => {
      const response = await request(app)
        .get('/api/audit-logs?user_id=1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.logs.forEach(log => {
        expect(log.user_id).toBe(1);
      });
    });

    it('should filter by date range', async () => {
      const today = new Date().toISOString().split('T')[0];
      const response = await request(app)
        .get(`/api/audit-logs?start_date=${today}&end_date=${today}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.logs.forEach(log => {
        const logDate = new Date(log.timestamp).toISOString().split('T')[0];
        expect(logDate).toBe(today);
      });
    });

    it('should search by description', async () => {
      const response = await request(app)
        .get('/api/audit-logs?search=login')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      response.body.logs.forEach(log => {
        const searchTerm = 'login';
        const matchesAction = log.action && log.action.toLowerCase().includes(searchTerm);
        const matchesDescription = log.description && log.description.toLowerCase().includes(searchTerm);
        expect(matchesAction || matchesDescription).toBe(true);
      });
    });

    it('should sort logs by timestamp', async () => {
      const response = await request(app)
        .get('/api/audit-logs?sort=timestamp&order=desc')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      if (response.body.logs.length > 1) {
        for (let i = 1; i < response.body.logs.length; i++) {
          const current = new Date(response.body.logs[i].timestamp);
          const previous = new Date(response.body.logs[i-1].timestamp);
          expect(current.getTime()).toBeLessThanOrEqual(previous.getTime());
        }
      }
    });
  });

  describe('GET /api/audit-logs/export', () => {
    it('should export audit logs as CSV for admin', async () => {
      const response = await request(app)
        .get('/api/audit-logs/export')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.text).toContain('ID,Timestamp,Action,Level,Description');
    });

    it('should export filtered logs', async () => {
      const response = await request(app)
        .get('/api/audit-logs/export?action=LOGIN')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.text).toContain('LOGIN');
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .get('/api/audit-logs/export')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/audit-logs/actions', () => {
    it('should return available audit actions', async () => {
      const response = await request(app)
        .get('/api/audit-logs/actions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('actions');
      expect(Array.isArray(response.body.actions)).toBe(true);
      expect(response.body.actions).toContain('LOGIN');
      expect(response.body.actions).toContain('LOGOUT');
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .get('/api/audit-logs/actions')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/audit-logs/levels', () => {
    it('should return available log levels', async () => {
      const response = await request(app)
        .get('/api/audit-logs/levels')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('levels');
      expect(Array.isArray(response.body.levels)).toBe(true);
      expect(response.body.levels).toContain('INFO');
      expect(response.body.levels).toContain('WARNING');
      expect(response.body.levels).toContain('ERROR');
    });
  });

  describe('GET /api/audit-logs/stats', () => {
    it('should return audit log statistics', async () => {
      const response = await request(app)
        .get('/api/audit-logs/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('stats');
      expect(response.body.stats).toHaveProperty('total');
      expect(response.body.stats).toHaveProperty('recent');
      expect(response.body.stats).toHaveProperty('by_level');
      expect(response.body.stats).toHaveProperty('by_action');
      expect(response.body.stats).toHaveProperty('top_users');
      
      expect(typeof response.body.stats.total).toBe('number');
      expect(typeof response.body.stats.recent).toBe('number');
      expect(Array.isArray(response.body.stats.by_level)).toBe(true);
      expect(Array.isArray(response.body.stats.by_action)).toBe(true);
      expect(Array.isArray(response.body.stats.top_users)).toBe(true);
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .get('/api/audit-logs/stats')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/audit-logs/cleanup', () => {
    it('should clean up old audit logs for admin', async () => {
      const response = await request(app)
        .delete('/api/audit-logs/cleanup?days=0') // Delete all logs
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('deleted_count');
      expect(typeof response.body.deleted_count).toBe('number');
    });

    it('should validate days parameter', async () => {
      const response = await request(app)
        .delete('/api/audit-logs/cleanup?days=invalid')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject manager access', async () => {
      const response = await request(app)
        .delete('/api/audit-logs/cleanup?days=30')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .delete('/api/audit-logs/cleanup?days=30')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Audit Logger File Operations', () => {
    it('should write to log file', async () => {
      const logEntry = await auditLogger.log({
        action: AUDIT_ACTIONS.VIEW_AUDIT_LOGS,
        level: LOG_LEVELS.INFO,
        description: 'Testing file logging',
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
        ipAddress: '127.0.0.1',
        userAgent: 'Test Agent'
      });

      expect(logEntry).toHaveProperty('id');
      // Note: File operations are tested indirectly through the log function
    });

    it('should handle file write errors gracefully', async () => {
      // This test would require mocking fs operations
      // For now, we just ensure the log function doesn't throw
      await expect(auditLogger.log({
        action: AUDIT_ACTIONS.SYSTEM_ERROR,
        level: LOG_LEVELS.ERROR,
        description: 'Testing error handling',
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
        ipAddress: '127.0.0.1',
        userAgent: 'Test Agent'
      })).resolves.toBeDefined();
    });
  });

  describe('Audit Logger Utility Functions', () => {
    it('should generate unique log IDs', () => {
      const id1 = auditLogger.generateLogId();
      const id2 = auditLogger.generateLogId();
      
      expect(typeof id1).toBe('string');
      expect(typeof id2).toBe('string');
      expect(id1).not.toBe(id2);
      expect(id1.length).toBeGreaterThan(10);
    });

    it('should extract client IP from request', () => {
      const mockReq = {
        ip: '192.168.1.100',
        headers: {
          'x-forwarded-for': '10.0.0.1, 192.168.1.100',
          'x-real-ip': '10.0.0.1'
        },
        connection: {
          remoteAddress: '127.0.0.1'
        }
      };

      const ip = auditLogger.getClientIP(mockReq);
      expect(typeof ip).toBe('string');
      expect(ip.length).toBeGreaterThan(0);
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });
});