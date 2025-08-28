import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { supabaseHelpers, subscribeToTable, unsubscribeFromTable } from '../../services/supabase';
import { applicationsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  MagnifyingGlassIcon,
  EyeIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  UserIcon,
  WifiIcon
} from '@heroicons/react/24/outline';

const ApplicationsPageRealtime = () => {
  const { showError, showSuccess, showInfo } = useNotification();
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(true);
  const [subscription, setSubscription] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    product_type: 'all',
    search: '',
    date_from: '',
    date_to: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [sortBy] = useState('created_at');
  const [sortOrder] = useState('desc');

  // Real-time callback for application changes
  const handleRealTimeUpdate = useCallback((payload) => {
    console.log('Real-time update received:', payload);
    
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        setApplications(prev => {
          // Check if application already exists to avoid duplicates
          const exists = prev.some(app => app.id === newRecord.id);
          if (!exists) {
            showInfo(`New application received: ${newRecord.applicant_name}`);
            return [newRecord, ...prev];
          }
          return prev;
        });
        break;
        
      case 'UPDATE':
        setApplications(prev => 
          prev.map(app => 
            app.id === newRecord.id ? { ...app, ...newRecord } : app
          )
        );
        if (oldRecord.status !== newRecord.status) {
          showInfo(`Application ${newRecord.id} status changed to ${newRecord.status}`);
        }
        break;
        
      case 'DELETE':
        setApplications(prev => 
          prev.filter(app => app.id !== oldRecord.id)
        );
        showInfo(`Application ${oldRecord.id} was deleted`);
        break;
        
      default:
        break;
    }
  }, [showInfo]);

  // Setup real-time subscription
  useEffect(() => {
    if (isRealTimeEnabled) {
      const sub = subscribeToTable('applications', handleRealTimeUpdate);
      setSubscription(sub);
      
      return () => {
        if (sub) {
          unsubscribeFromTable(sub);
        }
      };
    }
  }, [isRealTimeEnabled, handleRealTimeUpdate]);

  // Fetch applications using Supabase
  const fetchApplicationsWithSupabase = useCallback(async () => {
    try {
      setIsLoading(true);
      
      let query = {
        select: `
          id,
          applicant_name,
          applicant_email,
          applicant_phone,
          product_type,
          loan_amount,
          status,
          created_at,
          updated_at,
          verification_status,
          risk_score
        `,
        orderBy: { column: sortBy, ascending: sortOrder === 'asc' }
      };

      // Apply filters
      const searchFilters = {};
      if (filters.status !== 'all') {
        searchFilters.status = filters.status;
      }
      if (filters.product_type !== 'all') {
        searchFilters.product_type = filters.product_type;
      }
      if (filters.search) {
        searchFilters.applicant_name = `%${filters.search}%`;
      }

      const data = await supabaseHelpers.search('applications', searchFilters, query.select, query.orderBy);
      
      setApplications(data || []);
      setPagination(prev => ({
        ...prev,
        total: data?.length || 0,
        totalPages: Math.ceil((data?.length || 0) / prev.limit)
      }));
      
    } catch (error) {
      console.error('Failed to fetch applications with Supabase:', error);
      showError('Failed to fetch applications');
    } finally {
      setIsLoading(false);
    }
  }, [filters, sortBy, sortOrder, showError]);

  // Fallback to API method
  const fetchApplicationsWithAPI = useCallback(async () => {
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value && value !== 'all')
        )
      };

      const response = await applicationsAPI.getAll(params);
      const { applications: apps, pagination: paginationData } = response.data;
      
      setApplications(apps);
      setPagination(prev => ({
        ...prev,
        total: paginationData.total,
        totalPages: paginationData.totalPages
      }));
      
    } catch (error) {
      console.error('Failed to fetch applications:', error);
      showError(handleAPIError(error));
    }
  }, [filters, sortBy, sortOrder, pagination.page, pagination.limit, showError]);

  // Main fetch function
  const fetchApplications = useCallback(() => {
    if (isRealTimeEnabled) {
      return fetchApplicationsWithSupabase();
    } else {
      return fetchApplicationsWithAPI();
    }
  }, [isRealTimeEnabled, fetchApplicationsWithSupabase, fetchApplicationsWithAPI]);

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRealTimeEnabled, filters, sortBy, sortOrder, pagination.page, pagination.limit]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchApplications();
    setIsRefreshing(false);
    showSuccess('Applications refreshed');
  };

  const toggleRealTime = () => {
    setIsRealTimeEnabled(prev => {
      const newState = !prev;
      if (!newState && subscription) {
        unsubscribeFromTable(subscription);
        setSubscription(null);
      }
      showInfo(newState ? 'Real-time updates enabled' : 'Real-time updates disabled');
      return newState;
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      REVIEW: { color: 'bg-yellow-100 text-yellow-800', icon: ClockIcon, label: 'Under Review' },
      APPROVED: { color: 'bg-green-100 text-green-800', icon: CheckCircleIcon, label: 'Approved' },
      REJECTED: { color: 'bg-red-100 text-red-800', icon: XCircleIcon, label: 'Rejected' },
      CONDITIONAL: { color: 'bg-blue-100 text-blue-800', icon: ExclamationTriangleIcon, label: 'Conditional' }
    };

    const config = statusConfig[status] || statusConfig.REVIEW;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Applications (Real-time)</h1>
              <p className="text-gray-600">
                Manage and review loan applications with live updates
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {/* Real-time toggle */}
              <button
                onClick={toggleRealTime}
                className={`inline-flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  isRealTimeEnabled
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                <WifiIcon className={`w-4 h-4 mr-2 ${isRealTimeEnabled ? 'text-green-600' : 'text-gray-400'}`} />
                {isRealTimeEnabled ? 'Live Updates ON' : 'Live Updates OFF'}
              </button>
              
              {/* Refresh button */}
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center px-4 py-2 bg-zinduka-navy text-white rounded-md hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowPathIcon className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Applications
              </label>
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-zinduka-gold focus:ring-zinduka-gold"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-zinduka-gold focus:ring-zinduka-gold"
              >
                <option value="all">All Statuses</option>
                <option value="REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="CONDITIONAL">Conditional</option>
              </select>
            </div>

            {/* Product Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Type
              </label>
              <select
                value={filters.product_type}
                onChange={(e) => handleFilterChange('product_type', e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-zinduka-gold focus:ring-zinduka-gold"
              >
                <option value="all">All Products</option>
                <option value="airtime">Airtime Advance</option>
                <option value="cash">Cash Loan</option>
                <option value="device">Device Finance</option>
                <option value="bnpl">Buy Now Pay Later</option>
              </select>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range
              </label>
              <div className="flex space-x-2">
                <input
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => handleFilterChange('date_from', e.target.value)}
                  className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-zinduka-gold focus:ring-zinduka-gold"
                />
                <input
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => handleFilterChange('date_to', e.target.value)}
                  className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-zinduka-gold focus:ring-zinduka-gold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Applications Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Applicant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product & Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Risk Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {applications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-zinduka-gold flex items-center justify-center">
                            <UserIcon className="h-5 w-5 text-white" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {application.applicant_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {application.applicant_email}
                          </div>
                          <div className="text-sm text-gray-500">
                            {application.applicant_phone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {application.product_type?.toUpperCase()}
                      </div>
                      <div className="text-sm font-medium text-zinduka-navy">
                        {formatCurrency(application.loan_amount)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(application.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {application.risk_score ? `${application.risk_score}%` : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(application.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Link
                        to={`/staff/applications/${application.id}`}
                        className="text-zinduka-navy hover:text-zinduka-navy-dark inline-flex items-center"
                      >
                        <EyeIcon className="w-4 h-4 mr-1" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {applications.length === 0 && (
            <div className="text-center py-12">
              <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No applications found</h3>
              <p className="mt-1 text-sm text-gray-500">
                No applications match your current filters.
              </p>
            </div>
          )}
        </div>

        {/* Real-time Status Indicator */}
        {isRealTimeEnabled && (
          <div className="mt-4 flex items-center justify-center">
            <div className="flex items-center space-x-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live updates active - new applications will appear automatically</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationsPageRealtime;