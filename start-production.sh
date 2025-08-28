#!/bin/bash

# Zinduka Application Production Starter
# This script starts both frontend and backend in production mode

echo "🚀 Starting Zinduka Application in Production Mode..."

# Set base directory
BASE_DIR="$(pwd)"
echo "📁 Base directory: $BASE_DIR"

# Check if build exists
if [ ! -d "$BASE_DIR/frontend/build" ]; then
    echo "❌ Frontend build not found. Please run ./deploy.sh first"
    exit 1
fi

# Function to cleanup on exit
cleanup() {
    echo "\n🛑 Shutting down services..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "✅ Services stopped"
    exit 0
}

# Set trap for cleanup
trap cleanup SIGINT SIGTERM

# Start backend
echo "\n🔧 Starting Backend Server..."
cd "$BASE_DIR/backend"
PORT=5001 NODE_ENV=production npm start &
BACKEND_PID=$!
echo "✅ Backend started (PID: $BACKEND_PID) on http://localhost:5001"

# Wait a moment for backend to start
sleep 3

# Start frontend
echo "\n🎨 Starting Frontend Server..."
cd "$BASE_DIR/frontend"
serve -s build -l 3000 &
FRONTEND_PID=$!
echo "✅ Frontend started (PID: $FRONTEND_PID) on http://localhost:3000"

echo "\n🎯 Application is now running!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔗 Backend:  http://localhost:5001"
echo "📡 API:      http://localhost:5001/api"
echo "\n⚠️  Authentication is disabled - all staff routes are accessible"
echo "\n📝 Press Ctrl+C to stop all services"

# Wait for processes
wait $BACKEND_PID $FRONTEND_PID