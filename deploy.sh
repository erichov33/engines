#!/bin/bash

# Zinduka Application Deployment Script
# This script deploys the frontend and backend for production

echo "🚀 Starting Zinduka Application Deployment..."

# Check if required dependencies are installed
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed. Aborting." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed. Aborting." >&2; exit 1; }

# Set deployment directory
DEPLOY_DIR="$(pwd)"
echo "📁 Deployment directory: $DEPLOY_DIR"

# Frontend deployment
echo "\n🎨 Building Frontend..."
cd "$DEPLOY_DIR/frontend"
npm run build
if [ $? -eq 0 ]; then
    echo "✅ Frontend build completed successfully"
else
    echo "❌ Frontend build failed"
    exit 1
fi

# Install serve globally if not present
if ! command -v serve >/dev/null 2>&1; then
    echo "📦 Installing serve globally..."
    npm install -g serve
fi

# Backend preparation
echo "\n🔧 Preparing Backend..."
cd "$DEPLOY_DIR/backend"
npm install --production
if [ $? -eq 0 ]; then
    echo "✅ Backend dependencies installed"
else
    echo "❌ Backend dependency installation failed"
    exit 1
fi

echo "\n🎯 Deployment completed successfully!"
echo "\n📋 To start the application:"
echo "   Backend:  cd backend && PORT=5001 npm start"
echo "   Frontend: cd frontend && serve -s build -l 3000"
echo "\n🌐 Application URLs:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:5001"
echo "   API:      http://localhost:5001/api"
echo "\n⚠️  Note: Authentication is currently disabled for development"
echo "   All staff routes are accessible without login"