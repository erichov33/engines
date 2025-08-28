const request = require('supertest');
const app = require('../server');
const { initializeDatabase, closeDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

// Test database setup
process.env.DB_PATH = ':memory:applications';
process.env.JWT_SECRET = 'test-secret-key';

describe('Applications Routes', () => {
  let staffToken;
  let adminToken;
  let testApplication;

  beforeAll(async () => {
    await initializeDatabase();
    
    const db = require('../config/database').getDatabase();
    
    // Create test users
    const staffPassword = await bcrypt.hash('StaffPassword123', 10);
    const adminPassword = await bcrypt.hash('AdminPassword123', 10);
    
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

    // Generate tokens
    staffToken = jwt.sign(
      { id: 1, email: 'staff@example.com', role: 'staff' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    adminToken = jwt.sign(
      { id: 2, email: 'admin@example.com', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test products
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO products (name, type, description, min_amount, max_amount, 
         min_score_required, max_score_required, interest_rate, term_months, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'Personal Loan', 'personal_loan', 'Quick personal loan',
          1000, 50000, 300, 850, 12.5, 24, true
        ],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('POST /api/applications', () => {
    it('should create a new application with valid data', async () => {
      const applicationData = {
        customer_name: 'John Doe',
        customer_id: '1234567890',
        customer_email: 'john@example.com',
        customer_phone: '+1234567890',
        employment_status: 'employed',
        monthly_income: 5000,
        employment_duration: 24,
        requested_amount: 10000,
        loan_purpose: 'debt_consolidation'
      };

      const response = await request(app)
        .post('/api/applications')
        .send(applicationData)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('application');
      expect(response.body.application).toHaveProperty('reference_number');
      expect(response.body.application.customer_name).toBe(applicationData.customer_name);
      expect(response.body.application.status).toBe('pending_verification');
      
      testApplication = response.body.application;
    });

    it('should validate required fields', async () => {
      const incompleteData = {
        customer_name: 'Jane Doe'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/applications')
        .send(incompleteData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
    });

    it('should validate email format', async () => {
      const invalidEmailData = {
        customer_name: 'Jane Doe',
        customer_id: '0987654321',
        customer_email: 'invalid-email',
        customer_phone: '+1234567890',
        employment_status: 'employed',
        monthly_income: 5000,
        employment_duration: 24,
        requested_amount: 10000,
        loan_purpose: 'debt_consolidation'
      };

      const response = await request(app)
        .post('/api/applications')
        .send(invalidEmailData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should validate income amount', async () => {
      const invalidIncomeData = {
        customer_name: 'Jane Doe',
        customer_id: '0987654321',
        customer_email: 'jane@example.com',
        customer_phone: '+1234567890',
        employment_status: 'employed',
        monthly_income: -1000, // Invalid negative income
        employment_duration: 24,
        requested_amount: 10000,
        loan_purpose: 'debt_consolidation'
      };

      const response = await request(app)
        .post('/api/applications')
        .send(invalidIncomeData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('GET /api/applications', () => {
    it('should return applications list for staff', async () => {
      const response = await request(app)
        .get('/api/applications')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('applications');
      expect(Array.isArray(response.body.applications)).toBe(true);
      expect(response.body.applications.length).toBeGreaterThan(0);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/applications?page=1&limit=5')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('pagination');
      expect(response.body.pagination).toHaveProperty('page', 1);
      expect(response.body.pagination).toHaveProperty('limit', 5);
    });

    it('should support filtering by status', async () => {
      const response = await request(app)
        .get('/api/applications?status=pending_verification')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.applications.forEach(app => {
        expect(app.status).toBe('pending_verification');
      });
    });

    it('should support search functionality', async () => {
      const response = await request(app)
        .get('/api/applications?search=John')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      if (response.body.applications.length > 0) {
        expect(response.body.applications[0].customer_name).toContain('John');
      }
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .get('/api/applications')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/applications/:id', () => {
    it('should return specific application for staff', async () => {
      const response = await request(app)
        .get(`/api/applications/${testApplication.id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('application');
      expect(response.body.application.id).toBe(testApplication.id);
    });

    it('should return 404 for non-existent application', async () => {
      const response = await request(app)
        .get('/api/applications/99999')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .get(`/api/applications/${testApplication.id}`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/applications/status/:referenceNumber', () => {
    it('should return application status with valid reference and phone', async () => {
      const response = await request(app)
        .get(`/api/applications/status/${testApplication.reference_number}`)
        .query({ phone: testApplication.customer_phone })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('application');
      expect(response.body.application.reference_number).toBe(testApplication.reference_number);
    });

    it('should return 404 with invalid reference number', async () => {
      const response = await request(app)
        .get('/api/applications/status/INVALID123')
        .query({ phone: testApplication.customer_phone })
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 404 with wrong phone number', async () => {
      const response = await request(app)
        .get(`/api/applications/status/${testApplication.reference_number}`)
        .query({ phone: '+9999999999' })
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should require phone number parameter', async () => {
      const response = await request(app)
        .get(`/api/applications/status/${testApplication.reference_number}`)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('PUT /api/applications/:id/verify', () => {
    it('should verify application with staff token', async () => {
      const verificationData = {
        verification_status: 'verified',
        verification_notes: 'All documents verified successfully'
      };

      const response = await request(app)
        .put(`/api/applications/${testApplication.id}/verify`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send(verificationData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.application.verification_status).toBe('verified');
    });

    it('should validate verification status', async () => {
      const invalidData = {
        verification_status: 'invalid_status',
        verification_notes: 'Test notes'
      };

      const response = await request(app)
        .put(`/api/applications/${testApplication.id}/verify`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .put(`/api/applications/${testApplication.id}/verify`)
        .send({ verification_status: 'verified' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/applications/:id/process', () => {
    it('should process verified application', async () => {
      const response = await request(app)
        .post(`/api/applications/${testApplication.id}/process`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('decision');
      expect(response.body.decision).toHaveProperty('automated_score');
      expect(response.body.decision).toHaveProperty('automated_decision');
    });

    it('should reject processing unverified application', async () => {
      // Create unverified application
      const db = require('../config/database').getDatabase();
      let unverifiedAppId;
      
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO applications (reference_number, customer_name, customer_id, 
           customer_email, customer_phone, employment_status, monthly_income, 
           employment_duration, requested_amount, loan_purpose, verification_status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            'TEST-UNVERIFIED-001', 'Test User', '1111111111', 'test@example.com',
            '+1111111111', 'employed', 3000, 12, 5000, 'personal', 'pending'
          ],
          function(err) {
            if (err) reject(err);
            else {
              unverifiedAppId = this.lastID;
              resolve();
            }
          }
        );
      });

      const response = await request(app)
        .post(`/api/applications/${unverifiedAppId}/process`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .post(`/api/applications/${testApplication.id}/process`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/applications/stats', () => {
    it('should return application statistics for staff', async () => {
      const response = await request(app)
        .get('/api/applications/stats')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('stats');
      expect(response.body.stats).toHaveProperty('total');
      expect(response.body.stats).toHaveProperty('by_status');
      expect(response.body.stats).toHaveProperty('recent_activity');
    });

    it('should reject unauthorized access', async () => {
      const response = await request(app)
        .get('/api/applications/stats')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });
});