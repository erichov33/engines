import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import NotificationContainer from './components/NotificationContainer';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';
import { initializeBundleOptimizations } from './utils/bundleOptimization';
import { preloadCriticalComponents } from './utils/componentSplitting';
import PerformanceMonitor from './components/PerformanceMonitor';
import './styles/animations.css';

// Lazy load components for better performance
// Public Pages
const HomePage = lazy(() => import('./pages/public/HomePage'));
const ApplyPage = lazy(() => import('./pages/public/ApplyPage'));
const ApplicationStatus = lazy(() => import('./pages/public/ApplicationStatus'));
const ProductsPage = lazy(() => import('./pages/public/ProductsPage'));

// Staff Pages
const Dashboard = lazy(() => import('./pages/staff/Dashboard'));
const ApplicationsQueue = lazy(() => import('./pages/staff/ApplicationsQueue'));
const ApplicationsPageRealtime = lazy(() => import('./pages/staff/ApplicationsPageRealtime'));
const ApplicationDetails = lazy(() => import('./pages/staff/ApplicationDetails'));
const ProductManagement = lazy(() => import('./pages/staff/ProductManagement'));
const UserManagement = lazy(() => import('./pages/staff/UserManagement'));
const AuditLogs = lazy(() => import('./pages/staff/AuditLogs'));
const WorkflowBuilder = lazy(() => import('./pages/staff/WorkflowBuilder'));
const VerificationDashboard = lazy(() => import('./pages/staff/VerificationDashboard'));
const VerificationStatus = lazy(() => import('./pages/staff/VerificationStatus'));

// Error Pages
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// UI Showcase
const UIShowcase = lazy(() => import('./components/UIShowcase'));

// Loading fallback component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <LoadingSpinner size="lg" />
  </div>
);

function App() {
  // Initialize bundle optimizations on app load
  useEffect(() => {
    initializeBundleOptimizations();
    preloadCriticalComponents();
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <Router>
            <div className="min-h-screen bg-gray-50 flex flex-col">
              <Navbar />
              
              <main className="flex-1">
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/apply" element={<ApplyPage />} />
                <Route path="/status" element={<ApplicationStatus />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/ui-showcase" element={<UIShowcase />} />
                

                
                {/* Staff Routes (Authentication Disabled) */}
                <Route 
                  path="/staff/dashboard" 
                  element={<Dashboard />} 
                />
                <Route 
                  path="/staff/applications" 
                  element={<ApplicationsQueue />} 
                />
                <Route 
                  path="/staff/applications-realtime" 
                  element={<ApplicationsPageRealtime />} 
                />
                <Route 
                  path="/staff/applications/:id" 
                  element={<ApplicationDetails />} 
                />
                <Route 
                  path="/staff/products" 
                  element={<ProductManagement />} 
                />
                <Route 
                  path="/staff/users" 
                  element={<UserManagement />} 
                />
                <Route 
                  path="/staff/audit" 
                  element={<AuditLogs />}
                />
                <Route 
                  path="/staff/workflows" 
                  element={<WorkflowBuilder />}
                />
                <Route 
                  path="/staff/verifications/dashboard" 
                  element={<VerificationDashboard />}
                />
                <Route 
                  path="/staff/verifications/status" 
                  element={<VerificationStatus />}
                />
                <Route 
                  path="/staff/verifications" 
                  element={<Navigate to="/staff/verifications/dashboard" replace />}
                />
                
                {/* Redirects */}
                <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
                
                {/* 404 Page */}
                <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
            
            <Footer />
            <NotificationContainer />
          </div>
          <PerformanceMonitor />
        </Router>
      </NotificationProvider>
    </AuthProvider>
  </ErrorBoundary>
  );
}

export default App;