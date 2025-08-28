# Loan Management System

A comprehensive loan management platform built with React frontend and Node.js backend, featuring automated scoring, product recommendations, and compliance audit logging.

## Project Structure

```
engines/
├── backend/          # Node.js/Express API server
│   ├── config/           # Database and app configuration
│   ├── middleware/       # Express middleware (auth, audit)
│   ├── routes/           # API route handlers
│   ├── services/         # Business logic services
│   └── tests/            # Comprehensive test suites
├── frontend/         # React web application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Application pages
│   │   ├── services/      # API service layer
│   │   └── utils/         # Utility functions
│   └── public/
├── package.json      # Root package configuration
└── README.md         # This file
```

## Features

### Core Functionality
- **Loan Application Management**: Complete application lifecycle from submission to decision
- **Automated Credit Scoring**: AI-powered scoring engine with configurable parameters
- **Product Catalog**: Dynamic loan product management with recommendation engine
- **User Management**: Role-based access control (Admin, Manager, Staff)
- **Audit Logging**: Comprehensive compliance tracking and reporting
- **Real-time Dashboard**: Staff interface for application management
- **Customer Portal**: User-friendly application submission and tracking

### Customer-Facing
- Multi-step loan application form
- Document upload with drag-and-drop
- Application status tracking with reference number
- Product recommendations based on profile
- Real-time application status updates

### Internal Staff
- Authentication system with JWT tokens
- Role-based access control (Admin/Manager/Staff)
- Document verification queue
- Automated scoring and decision engine
- Product recommendation system
- Manual override capabilities
- Comprehensive audit logging
- Application statistics and reporting
- Disbursement tracking

### Technical Features
- **RESTful API**: Well-documented backend services
- **JWT Authentication**: Secure token-based authentication
- **SQLite Database**: Lightweight, embedded database
- **Responsive Design**: Mobile-first frontend interface
- **Comprehensive Testing**: Unit and integration tests
- **Security**: Rate limiting, input validation, audit trails

### Products Supported
- Personal Loans
- Business Loans
- Auto Loans
- Home Loans
- Airtime Advance
- Device Finance
- BNPL (Buy Now Pay Later) Offers

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository and navigate to the project directory
2. Install all dependencies:
   ```bash
   npm run install-all
   ```

### Development

Run both frontend and backend in development mode:
```bash
npm run dev
```

Or run them separately:
```bash
# Backend only (runs on port 5000)
npm run server

# Frontend only (runs on port 3000)
npm run client
```

### Production Build

```bash
npm run build
npm start
```

## Default Users

The system comes with pre-configured users for testing:

| Role    | Email              | Password    | Permissions |
|---------|-------------------|-------------|-------------|
| Admin   | admin@example.com | Admin123!   | Full system access |
| Manager | manager@example.com | Manager123! | Application management, reports |
| Staff   | staff@example.com | Staff123!   | Application processing |

## API Documentation

### Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

### Core Endpoints

#### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/register` - Register new user (admin)
- `GET /api/auth/users` - List all users (admin)

#### Applications
- `POST /api/applications` - Submit new application
- `GET /api/applications` - List applications (staff+)
- `GET /api/applications/:id` - Get application details
- `GET /api/applications/status/:ref` - Check application status
- `PUT /api/applications/:id/verify` - Verify application
- `POST /api/applications/:id/process` - Process application
- `GET /api/applications/stats` - Application statistics

#### Products
- `GET /api/products` - List loan products
- `GET /api/products/:id` - Get product details
- `POST /api/products/recommendations` - Get product recommendations
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Deactivate product (admin)

#### Audit Logs
- `GET /api/audit-logs` - List audit logs (admin/manager)
- `GET /api/audit-logs/export` - Export logs as CSV
- `GET /api/audit-logs/stats` - Audit statistics
- `GET /api/audit-logs/actions` - Available audit actions
- `GET /api/audit-logs/levels` - Available log levels
- `DELETE /api/audit-logs/cleanup` - Clean old logs (admin)

### Request/Response Examples

#### Submit Application
```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "John Doe",
    "customer_id": "1234567890",
    "customer_email": "john@example.com",
    "customer_phone": "+1234567890",
    "employment_status": "employed",
    "monthly_income": 5000,
    "employment_duration": 24,
    "requested_amount": 10000,
    "loan_purpose": "debt_consolidation"
  }'
```

#### Get Product Recommendations
```bash
curl -X POST http://localhost:5000/api/products/recommendations \
  -H "Content-Type: application/json" \
  -d '{
    "monthly_income": 5000,
    "employment_status": "employed",
    "employment_duration": 24,
    "requested_amount": 15000,
    "loan_purpose": "debt_consolidation",
    "credit_score": 650
  }'
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'staff')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Applications Table
```sql
CREATE TABLE applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  employment_status TEXT NOT NULL,
  monthly_income REAL NOT NULL,
  employment_duration INTEGER NOT NULL,
  requested_amount REAL NOT NULL,
  loan_purpose TEXT NOT NULL,
  status TEXT DEFAULT 'pending_verification',
  verification_status TEXT DEFAULT 'pending',
  verification_notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Products Table
```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  min_amount REAL NOT NULL,
  max_amount REAL NOT NULL,
  min_score_required INTEGER DEFAULT 300,
  max_score_required INTEGER DEFAULT 850,
  interest_rate REAL NOT NULL,
  term_months INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Audit Logs Table
```sql
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  action TEXT NOT NULL,
  level TEXT NOT NULL,
  description TEXT NOT NULL,
  user_id INTEGER,
  username TEXT,
  user_name TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Testing

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test

# Test coverage
npm run test:coverage

# Run specific test file
npm test auth.test.js
```

### Test Structure

- **Unit Tests**: Individual component/function testing
- **Integration Tests**: API endpoint testing
- **Authentication Tests**: Login/logout/authorization
- **Application Tests**: Loan application lifecycle
- **Product Tests**: Product management and recommendations
- **Audit Tests**: Compliance and logging functionality

### Test Files
- `auth.test.js` - Authentication and user management
- `applications.test.js` - Application submission and processing
- `products.test.js` - Product catalog and recommendations
- `auditLogs.test.js` - Audit logging and compliance

## Environment Variables

### Backend (.env)
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
DB_PATH=./data/development.db

# Security
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Audit Logging
AUDIT_LOG_FILE=./logs/audit.log
AUDIT_LOG_RETENTION_DAYS=365
```

## Deployment

### Production Build

```bash
# Build frontend
cd frontend
npm run build

# Start production server
cd ../backend
NODE_ENV=production npm start
```

### Production Environment Variables

```env
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
DB_PATH=./data/production.db

# Security
JWT_SECRET=your-super-secret-jwt-key-for-production
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Audit Logging
AUDIT_LOG_FILE=./logs/audit.log
AUDIT_LOG_RETENTION_DAYS=365
```

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:16-alpine

WORKDIR /app

# Copy backend
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --only=production

# Copy frontend build
COPY frontend/build ./frontend/build

# Copy backend source
COPY backend ./backend

EXPOSE 5000

CMD ["node", "backend/server.js"]
```

## Security Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- Session management

### Data Protection
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CORS configuration
- Rate limiting

### Audit & Compliance
- Comprehensive audit logging
- User action tracking
- Data access monitoring
- Compliance reporting
- Log retention policies

## Monitoring & Logging

### Application Logs
- Request/response logging
- Error tracking
- Performance monitoring
- Security event logging

### Audit Logs
- User authentication events
- Data access and modifications
- Administrative actions
- System configuration changes

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   ```bash
   # Reinitialize database
   cd backend
   npm run init-db
   ```

2. **Authentication Issues**
   ```bash
   # Check JWT secret configuration
   # Verify user credentials
   # Check token expiration
   ```

3. **Port Conflicts**
   ```bash
   # Change ports in configuration
   # Frontend: package.json scripts
   # Backend: .env PORT variable
   ```

### Debug Mode

```bash
# Enable debug logging
DEBUG=app:* npm run dev

# Database debugging
DB_DEBUG=true npm run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

### Code Style

- Use ESLint configuration
- Follow Prettier formatting
- Write meaningful commit messages
- Add JSDoc comments for functions
- Maintain test coverage above 80%

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the test files for usage examples

## Changelog

### Version 1.0.0
- Initial release
- Complete loan management system
- Automated scoring engine
- Product recommendation system
- Audit logging and compliance
- Comprehensive test suite
- Full documentation
NODE_ENV=development
DB_PATH=./database.sqlite
```

## Technology Stack

### Backend
- Node.js with Express
- SQLite database
- JWT authentication
- Multer for file uploads
- bcryptjs for password hashing

### Frontend
- React 18 with hooks
- React Router for navigation
- Tailwind CSS for styling
- Axios for API calls
- React Hook Form for form handling
- React Dropzone for file uploads

## Contributing

1. Follow the existing code style and patterns
2. Add appropriate error handling
3. Include audit logging for all decision points
4. Test both happy path and edge cases
5. Update documentation as needed

## License

MIT License - see LICENSE file for details