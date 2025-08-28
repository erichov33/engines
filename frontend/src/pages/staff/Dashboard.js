import React, { useState, useEffect, memo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, productsAPI, auditAPI, handleAPIError } from '../../services/api';

import {
  DocumentTextIcon,
  BanknotesIcon,
  UserGroupIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  CalendarIcon,
  CogIcon,
  EyeIcon
} from '@heroicons/react/24/outline';

const Dashboard = memo(() => {
  const { user } = useAuth();
  const { showError } = useNotification();
  const [dashboardData, setDashboardData] = useState({
    applications: {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      recent: []
    },
    products: {
      total: 0,
      active: 0
    },
    stats: {
      totalDisbursed: 0,
      averageScore: 0,
      approvalRate: 0
    }
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Fetch applications data
      const applicationsResponse = await applicationsAPI.getAll({ limit: 5 });
      const applications = applicationsResponse.data.applications;
      
      // Calculate application statistics
      const applicationStats = {
        total: applications.length,
        pending: applications.filter(app => app.status === 'REVIEW').length,
        approved: applications.filter(app => app.status === 'APPROVED').length,
        rejected: applications.filter(app => app.status === 'REJECTED').length,
        recent: applications.slice(0, 5)
      };
      
      // Fetch products data
      const productsResponse = await productsAPI.getAll();
      const products = productsResponse.data.products;
      
      const productStats = {
        total: products.length,
        active: products.filter(product => product.is_active).length
      };
      
      // Fetch product statistics for additional metrics
      const productStatsResponse = await productsAPI.getStats();
      const stats = productStatsResponse.data.recommendationStats;
      
      // Fetch recent audit logs
      const auditResponse = await auditAPI.getLogs({ limit: 10 });
      const recentLogs = auditResponse.data.logs;
      
      setDashboardData({
        applications: applicationStats,
        products: productStats,
        stats: {
          totalDisbursed: stats.total_decisions * 25000 || 0, // Estimated disbursement
          averageScore: stats.avg_score || 0,
          approvalRate: stats.total_decisions > 0 ? (stats.approved_count / stats.total_decisions * 100) : 0
        }
      });
      
      setRecentActivity(recentLogs);
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      showError(handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const getStatusIcon = useCallback((status) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'REJECTED':
        return <XCircleIcon className="w-5 h-5 text-red-500" />;
      case 'REVIEW':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
      case 'CONDITIONAL':
        return <ExclamationTriangleIcon className="w-5 h-5 text-orange-500" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-500" />;
    }
  }, []);

  const getStatusColor = useCallback((status) => {
    switch (status) {
      case 'APPROVED':
        return 'text-green-600 bg-green-50';
      case 'REJECTED':
        return 'text-red-600 bg-red-50';
      case 'REVIEW':
        return 'text-yellow-600 bg-yellow-50';
      case 'CONDITIONAL':
        return 'text-orange-600 bg-orange-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }, []);

  const formatCurrency = useCallback((amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  }, []);

  const formatDate = useCallback((dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);



  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Skeleton */}
          <div className="mb-8 sm:mb-12">
            <div className="animate-pulse">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
                <div className="flex items-center space-x-3 sm:space-x-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full"></div>
                  <div>
                    <div className="h-6 sm:h-8 bg-gray-200 rounded w-64 mb-2"></div>
                    <div className="h-4 sm:h-5 bg-gray-200 rounded w-48"></div>
                  </div>
                </div>
                <div className="h-10 sm:h-12 bg-gray-200 rounded-lg w-32"></div>
              </div>
            </div>
          </div>
          
          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="animate-pulse">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-lg"></div>
                    <div>
                      <div className="h-6 sm:h-8 bg-gray-200 rounded w-12 mb-1"></div>
                      <div className="h-3 bg-gray-200 rounded w-16"></div>
                    </div>
                  </div>
                  <div className="h-5 sm:h-6 bg-gray-200 rounded w-20 mb-2"></div>
                  <div className="h-3 sm:h-4 bg-gray-200 rounded w-24"></div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Charts Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {[...Array(2)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="animate-pulse">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 space-y-2 sm:space-y-0">
                    <div>
                      <div className="h-5 sm:h-6 bg-gray-200 rounded w-32 mb-1"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                    <div className="h-8 bg-gray-200 rounded w-20"></div>
                  </div>
                  <div className="h-48 bg-gray-100 rounded-lg"></div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Recent Applications and Activity Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            {[...Array(2)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-200">
                  <div className="animate-pulse">
                    <div className="h-5 sm:h-6 bg-gray-200 rounded w-40"></div>
                  </div>
                </div>
                <div className="divide-y divide-gray-200">
                  {[...Array(3)].map((_, itemIndex) => (
                    <div key={itemIndex} className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="animate-pulse">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                          <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                          </div>
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          {/* Loading indicator */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center space-x-3 text-gray-600">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="text-sm sm:text-base font-medium">Loading dashboard data...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 sm:mb-12 animate-fade-in-up">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="animate-slide-in-left">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mr-3 sm:mr-4 transition-transform duration-300 hover:scale-110">
                  <UserGroupIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Welcome back, {user?.full_name || user?.email}
                  </h1>
                  <p className="text-base sm:text-lg lg:text-xl text-gray-600 mt-1 sm:mt-2">
                    Here's what's happening with your loan applications today.
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={fetchDashboardData}
              disabled={isLoading}
              className="inline-flex items-center px-4 py-2.5 sm:px-6 sm:py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg sm:rounded-xl hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:opacity-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 hover:scale-105 disabled:transform-none text-sm sm:text-base self-start sm:self-auto animate-slide-in-right"
            >
              <ArrowPathIcon className={`w-4 h-4 sm:w-5 sm:h-5 mr-2 transition-transform duration-300 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="font-semibold">Refresh</span>
            </button>
          </div>
        </div>

        {/* Main Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8 stagger-children">
          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 animate-fade-in-up animation-delay-100">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-blue-50 rounded-lg">
                <DocumentTextIcon className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-bold text-gray-900">{dashboardData.applications.total}</div>
                <div className="text-xs sm:text-sm text-gray-500">Total</div>
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">Inquiry</h3>
            <div className="flex items-center text-xs sm:text-sm">
              <span className="text-green-600 font-medium">+12%</span>
              <span className="text-gray-500 ml-1">from last month</span>
            </div>
          </div>

          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 animate-fade-in-up animation-delay-200">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-orange-50 rounded-lg">
                <UserGroupIcon className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-bold text-gray-900">{dashboardData.applications.approved}</div>
                <div className="text-xs sm:text-sm text-gray-500">Active</div>
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">Lead</h3>
            <div className="flex items-center text-xs sm:text-sm">
              <span className="text-green-600 font-medium">+8%</span>
              <span className="text-gray-500 ml-1">conversion rate</span>
            </div>
          </div>

          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 animate-fade-in-up animation-delay-300">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-green-50 rounded-lg">
                <CheckCircleIcon className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-bold text-gray-900">0</div>
                <div className="text-xs sm:text-sm text-gray-500">Approved</div>
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">Sanction</h3>
            <div className="flex items-center text-xs sm:text-sm">
              <span className="text-gray-500">Awaiting approvals</span>
            </div>
          </div>

          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 animate-fade-in-up animation-delay-400">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-purple-50 rounded-lg">
                <BanknotesIcon className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-bold text-gray-900">1</div>
                <div className="text-xs sm:text-sm text-gray-500">Processed</div>
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">Disbursement</h3>
            <div className="flex items-center text-xs sm:text-sm">
              <span className="text-green-600 font-medium">{formatCurrency(dashboardData.stats.totalDisbursed)}</span>
            </div>
          </div>
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {/* Disbursement Chart */}
          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 space-y-2 sm:space-y-0">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">Disbursement</h3>
                <p className="text-xs sm:text-sm text-gray-500">APR-2025 - SEP-2025</p>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="relative h-32 flex items-end justify-center">
              <svg className="w-full h-full" viewBox="0 0 200 80">
                <path
                  d="M20,60 Q60,20 100,40 T180,30"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="3"
                  className="drop-shadow-sm"
                />
                <circle cx="100" cy="40" r="4" fill="#3B82F6" />
              </svg>
            </div>
            <div className="mt-4 text-center">
              <div className="text-2xl font-bold text-gray-900">1</div>
              <div className="text-sm text-gray-500">Peak disbursements</div>
            </div>
          </div>

          {/* Lead Chart */}
          <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 space-y-2 sm:space-y-0">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">Lead</h3>
                <p className="text-xs sm:text-sm text-gray-500">APR-2025 - SEP-2025</p>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="relative h-32 flex items-end justify-center">
              <svg className="w-full h-full" viewBox="0 0 200 80">
                <path
                  d="M20,50 Q60,25 100,35 T180,25"
                  fill="none"
                  stroke="#06B6D4"
                  strokeWidth="3"
                  className="drop-shadow-sm"
                />
                <circle cx="100" cy="35" r="4" fill="#06B6D4" />
              </svg>
            </div>
            <div className="mt-4 text-center">
              <div className="text-2xl font-bold text-gray-900">2</div>
              <div className="text-sm text-gray-500">Active leads</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* Recent Applications */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <h2 className="text-base sm:text-lg font-medium text-gray-900">
                  Recent Applications
                </h2>
                <Link
                  to="/staff/applications"
                  className="text-sm text-zinduka-navy hover:text-zinduka-navy-dark font-medium"
                >
                  View all
                </Link>
              </div>
            </div>
            
            <div className="divide-y divide-gray-200">
              {dashboardData.applications.recent.length > 0 ? (
                dashboardData.applications.recent.map(application => (
                  <div key={application.id} className="px-4 py-3 sm:px-6 sm:py-4 hover:bg-gray-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {getStatusIcon(application.status)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {application.full_name}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500">
                              {formatCurrency(application.loan_amount)} • {application.product_type}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end space-x-2">
                        <div className="text-xs text-gray-500 sm:hidden">
                          {formatDate(application.created_at)}
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            getStatusColor(application.status)
                          }`}>
                            {application.status}
                          </span>
                          <Link
                            to={`/staff/applications/${application.id}`}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-500 hidden sm:block">
                      {formatDate(application.created_at)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-4 py-6 sm:px-6 sm:py-8 text-center">
                  <DocumentTextIcon className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm text-gray-500">No recent applications</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <h2 className="text-base sm:text-lg font-medium text-gray-900">
                  Recent Activity
                </h2>
                <Link
                  to="/staff/audit"
                  className="text-sm text-zinduka-navy hover:text-zinduka-navy-dark font-medium"
                >
                  View all
                </Link>
              </div>
            </div>
            
            <div className="divide-y divide-gray-200">
              {recentActivity.length > 0 ? (
                recentActivity.slice(0, 5).map(activity => (
                  <div key={activity.id} className="px-4 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <UserGroupIcon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm text-gray-900">
                          <span className="font-medium">{activity.user_email}</span>
                          {' '}{activity.action}
                        </p>
                        {activity.details && (
                          <p className="text-xs sm:text-sm text-gray-500 mt-1">
                            {activity.details}
                          </p>
                        )}
                        <div className="flex items-center mt-2 text-xs text-gray-500">
                          <CalendarIcon className="w-3 h-3 mr-1" />
                          {formatDate(activity.created_at)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-4 py-6 sm:px-6 sm:py-8 text-center">
                  <UserGroupIcon className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm text-gray-500">No recent activity</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 sm:mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">
            Quick Actions
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Link
              to="/staff/applications"
              className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <DocumentTextIcon className="w-5 h-5 sm:w-6 sm:h-6 text-zinduka-navy mr-2 sm:mr-3" />
              <div>
                <div className="text-xs sm:text-sm font-medium text-gray-900">Applications</div>
                <div className="text-xs text-gray-500 hidden sm:block">Review pending applications</div>
              </div>
            </Link>
            
            <Link
              to="/staff/workflows"
              className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <CogIcon className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 mr-2 sm:mr-3" />
              <div>
                <div className="text-xs sm:text-sm font-medium text-gray-900">Workflows</div>
                <div className="text-xs text-gray-500 hidden sm:block">Automate application processing</div>
              </div>
            </Link>
            
            <Link
              to="/staff/products"
              className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <BanknotesIcon className="w-5 h-5 sm:w-6 sm:h-6 text-zinduka-gold mr-2 sm:mr-3" />
              <div>
                <div className="text-xs sm:text-sm font-medium text-gray-900">Products</div>
                <div className="text-xs text-gray-500 hidden sm:block">Manage loan products</div>
              </div>
            </Link>
            
            {user?.role === 'admin' && (
              <Link
                to="/staff/users"
                className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <UserGroupIcon className="w-5 h-5 sm:w-6 sm:h-6 text-zinduka-navy mr-2 sm:mr-3" />
                <div>
                  <div className="text-xs sm:text-sm font-medium text-gray-900">Users</div>
                  <div className="text-xs text-gray-500 hidden sm:block">Manage staff users</div>
                </div>
              </Link>
            )}
            
            <Link
              to="/staff/audit"
              className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ChartBarIcon className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600 mr-2 sm:mr-3" />
              <div>
                <div className="text-xs sm:text-sm font-medium text-gray-900">Audit Logs</div>
                <div className="text-xs text-gray-500 hidden sm:block">View system activity</div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
});

export default Dashboard;