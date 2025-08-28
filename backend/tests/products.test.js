const request = require('supertest');
const app = require('../server');
const { initializeDatabase, closeDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Test database setup
process.env.DB_PATH = ':memory:products';
process.env.JWT_SECRET = 'test-secret-key';

describe('Products Routes', () => {
  let adminToken;
  let staffToken;
  let testProduct;

  beforeAll(async () => {
    await initializeDatabase();
    
    const db = require('../config/database').getDatabase();
    
    // Create test users
    const adminPassword = await bcrypt.hash('AdminPassword123', 10);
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
    
    staffToken = jwt.sign(
      { id: 2, email: 'staff@example.com', role: 'staff' },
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
          else {
            testProduct = { id: this.lastID };
            resolve();
          }
        }
      );
    });

    // Add more test products
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO products (name, type, description, min_amount, max_amount, 
         min_score_required, max_score_required, interest_rate, term_months, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'Business Loan', 'business_loan', 'Loan for business expansion',
          5000, 100000, 400, 850, 8.5, 36, true
        ],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO products (name, type, description, min_amount, max_amount, 
         min_score_required, max_score_required, interest_rate, term_months, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'Auto Loan', 'auto_loan', 'Vehicle financing',
          2000, 75000, 350, 850, 6.5, 60, false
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

  describe('GET /api/products', () => {
    it('should return all active products for public access', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('products');
      expect(Array.isArray(response.body.products)).toBe(true);
      expect(response.body.products.length).toBeGreaterThan(0);
      
      // Should only return active products
      response.body.products.forEach(product => {
        expect(product.is_active).toBe(1);
      });
    });

    it('should return all products including inactive for admin', async () => {
      const response = await request(app)
        .get('/api/products?include_inactive=true')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.products.length).toBeGreaterThanOrEqual(3);
      
      // Should include inactive products
      const inactiveProducts = response.body.products.filter(p => p.is_active === 0);
      expect(inactiveProducts.length).toBeGreaterThan(0);
    });

    it('should filter products by type', async () => {
      const response = await request(app)
        .get('/api/products?type=personal_loan')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.products.forEach(product => {
        expect(product.type).toBe('personal_loan');
      });
    });

    it('should filter products by amount range', async () => {
      const response = await request(app)
        .get('/api/products?min_amount=10000&max_amount=60000')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      response.body.products.forEach(product => {
        expect(product.min_amount).toBeLessThanOrEqual(60000);
        expect(product.max_amount).toBeGreaterThanOrEqual(10000);
      });
    });

    it('should sort products by interest rate', async () => {
      const response = await request(app)
        .get('/api/products?sort=interest_rate&order=asc')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      if (response.body.products.length > 1) {
        for (let i = 1; i < response.body.products.length; i++) {
          expect(response.body.products[i].interest_rate)
            .toBeGreaterThanOrEqual(response.body.products[i-1].interest_rate);
        }
      }
    });
  });

  describe('GET /api/products/:id', () => {
    it('should return specific product details', async () => {
      const response = await request(app)
        .get(`/api/products/${testProduct.id}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('product');
      expect(response.body.product.id).toBe(testProduct.id);
      expect(response.body.product.name).toBe('Personal Loan');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .get('/api/products/99999')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 404 for inactive product (public access)', async () => {
      const response = await request(app)
        .get('/api/products/3') // Auto Loan (inactive)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return inactive product for admin', async () => {
      const response = await request(app)
        .get('/api/products/3') // Auto Loan (inactive)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.product.is_active).toBe(0);
    });
  });

  describe('POST /api/products/recommendations', () => {
    it('should return product recommendations based on profile', async () => {
      const customerProfile = {
        monthly_income: 5000,
        employment_status: 'employed',
        employment_duration: 24,
        requested_amount: 15000,
        loan_purpose: 'debt_consolidation',
        credit_score: 650
      };

      const response = await request(app)
        .post('/api/products/recommendations')
        .send(customerProfile)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('recommendations');
      expect(Array.isArray(response.body.recommendations)).toBe(true);
      
      if (response.body.recommendations.length > 0) {
        response.body.recommendations.forEach(rec => {
          expect(rec).toHaveProperty('product');
          expect(rec).toHaveProperty('match_score');
          expect(rec).toHaveProperty('reasons');
          expect(rec.product.min_amount).toBeLessThanOrEqual(customerProfile.requested_amount);
          expect(rec.product.max_amount).toBeGreaterThanOrEqual(customerProfile.requested_amount);
        });
      }
    });

    it('should validate required fields in customer profile', async () => {
      const incompleteProfile = {
        monthly_income: 5000
        // Missing other required fields
      };

      const response = await request(app)
        .post('/api/products/recommendations')
        .send(incompleteProfile)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should handle profile with no matching products', async () => {
      const unmatchableProfile = {
        monthly_income: 1000,
        employment_status: 'unemployed',
        employment_duration: 0,
        requested_amount: 200000, // Too high
        loan_purpose: 'gambling',
        credit_score: 200 // Too low
      };

      const response = await request(app)
        .post('/api/products/recommendations')
        .send(unmatchableProfile)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.recommendations).toHaveLength(0);
    });

    it('should sort recommendations by match score', async () => {
      const customerProfile = {
        monthly_income: 8000,
        employment_status: 'employed',
        employment_duration: 36,
        requested_amount: 25000,
        loan_purpose: 'business',
        credit_score: 750
      };

      const response = await request(app)
        .post('/api/products/recommendations')
        .send(customerProfile)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      
      if (response.body.recommendations.length > 1) {
        for (let i = 1; i < response.body.recommendations.length; i++) {
          expect(response.body.recommendations[i].match_score)
            .toBeLessThanOrEqual(response.body.recommendations[i-1].match_score);
        }
      }
    });
  });

  describe('POST /api/products (Admin only)', () => {
    it('should create new product with admin token', async () => {
      const newProduct = {
        name: 'Home Loan',
        type: 'home_loan',
        description: 'Mortgage for home purchase',
        min_amount: 50000,
        max_amount: 500000,
        min_score_required: 600,
        max_score_required: 850,
        interest_rate: 4.5,
        term_months: 360,
        is_active: true
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newProduct)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('product');
      expect(response.body.product.name).toBe(newProduct.name);
      expect(response.body.product.type).toBe(newProduct.type);
    });

    it('should validate required fields', async () => {
      const incompleteProduct = {
        name: 'Incomplete Product'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(incompleteProduct)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should validate amount ranges', async () => {
      const invalidProduct = {
        name: 'Invalid Product',
        type: 'personal_loan',
        description: 'Test product',
        min_amount: 10000,
        max_amount: 5000, // Max less than min
        min_score_required: 300,
        max_score_required: 850,
        interest_rate: 12.0,
        term_months: 24,
        is_active: true
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidProduct)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject staff access', async () => {
      const newProduct = {
        name: 'Staff Product',
        type: 'personal_loan',
        description: 'Test product',
        min_amount: 1000,
        max_amount: 10000,
        min_score_required: 300,
        max_score_required: 850,
        interest_rate: 15.0,
        term_months: 12,
        is_active: true
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${staffToken}`)
        .send(newProduct)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });

    it('should reject unauthorized access', async () => {
      const newProduct = {
        name: 'Unauthorized Product',
        type: 'personal_loan',
        description: 'Test product',
        min_amount: 1000,
        max_amount: 10000,
        min_score_required: 300,
        max_score_required: 850,
        interest_rate: 15.0,
        term_months: 12,
        is_active: true
      };

      const response = await request(app)
        .post('/api/products')
        .send(newProduct)
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PUT /api/products/:id (Admin only)', () => {
    it('should update product with admin token', async () => {
      const updateData = {
        name: 'Updated Personal Loan',
        interest_rate: 11.5,
        description: 'Updated description'
      };

      const response = await request(app)
        .put(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.product.name).toBe(updateData.name);
      expect(response.body.product.interest_rate).toBe(updateData.interest_rate);
    });

    it('should validate amount ranges on update', async () => {
      const invalidUpdate = {
        min_amount: 20000,
        max_amount: 10000 // Max less than min
      };

      const response = await request(app)
        .put(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidUpdate)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .put('/api/products/99999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Non-existent' })
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .put(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ name: 'Staff Update' })
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/products/:id (Admin only)', () => {
    it('should deactivate product with admin token', async () => {
      const response = await request(app)
        .delete(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      
      // Verify product is deactivated
      const checkResponse = await request(app)
        .get(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(checkResponse.body.product.is_active).toBe(0);
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .delete('/api/products/99999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject staff access', async () => {
      const response = await request(app)
        .delete('/api/products/2')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });
});