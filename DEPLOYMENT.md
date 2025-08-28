# Zinduka Application Deployment Guide

## Overview
This guide provides instructions for deploying the Zinduka loan application system in production.

## Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)
- Git (for version control)

## Quick Deployment

### 1. Automated Deployment
```bash
# Run the deployment script
./deploy.sh
```

### 2. Start Production Services
```bash
# Start both frontend and backend
./start-production.sh
```

## Manual Deployment

### Frontend Deployment
```bash
cd frontend
npm install
npm run build

# Serve the built application
npm install -g serve
serve -s build -l 3000
```

### Backend Deployment
```bash
cd backend
npm install --production
PORT=5001 NODE_ENV=production npm start
```

## Application URLs
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5001/api
- **Health Check**: http://localhost:5001/api/auth/me

## Important Notes

### Authentication Status
⚠️ **Authentication is currently DISABLED for development purposes**

- All staff routes are accessible without login
- The system automatically assigns admin privileges to all requests
- This is intended for development and testing only

### Re-enabling Authentication
To restore authentication:

1. **Backend**: Edit `/backend/middleware/auth.js`
   - Uncomment the original authentication code
   - Comment out the bypass logic

2. **Frontend**: Edit `/frontend/src/App.js`
   - Wrap staff routes with `<ProtectedRoute>` components
   - Restore role-based access controls

## Environment Configuration

### Backend Environment Variables
```bash
PORT=5001
NODE_ENV=production
JWT_SECRET=your_jwt_secret_here
DB_PATH=./database.sqlite
```

### Frontend Configuration
- API base URL is configured for `http://localhost:5001/api`
- CORS is enabled for `http://localhost:3000`

## Database
- SQLite database is automatically created and seeded
- Default admin user: `admin@zinduka.com` / `admin123`
- Database file: `/backend/database.sqlite`

## Monitoring

### Health Checks
```bash
# Backend health
curl http://localhost:5001/api/auth/me

# Frontend availability
curl http://localhost:3000
```

### Logs
- Backend logs: Console output
- Audit logs: `/backend/logs/audit-YYYY-MM-DD.log`
- Frontend logs: Browser console

## Troubleshooting

### Common Issues
1. **Port conflicts**: Ensure ports 3000 and 5001 are available
2. **Build failures**: Check Node.js version compatibility
3. **Database errors**: Verify write permissions in backend directory

### Stopping Services
```bash
# If using start-production.sh
Ctrl+C

# Manual process termination
pkill -f "serve -s build"
pkill -f "node server.js"
```

## Security Considerations

⚠️ **Before production deployment**:
1. Enable authentication system
2. Configure proper JWT secrets
3. Set up HTTPS/SSL certificates
4. Configure proper CORS origins
5. Set up proper database security
6. Enable rate limiting
7. Configure proper logging and monitoring

## Support
For issues or questions, refer to the main README.md or contact the development team.