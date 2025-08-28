import React, { useState, useEffect, memo, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { applicationsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ApplicationTableRow from '../../components/ApplicationTableRow';
import { TableRowSkeleton, CardSkeleton } from '../../components/SkeletonLoader';
import { ProgressSpinner, ShimmerSkeleton, TableLoadingState, CardGridLoadingState } from '../../components/EnhancedLoadingStates';
import { ActionNotification, ConfirmationDialog, StatusIndicator, FloatingFeedback } from '../../components/EnhancedNotifications';
import { AccessibleButton, AccessibleFormField, AccessibleDropdown, AccessibleDropdownItem, SkipLink, AccessibleStatusBadge } from '../../components/AccessibilityEnhancements';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Badge from '../../components/Badge';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  EllipsisVerticalIcon,
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  ArrowDownTrayIcon,
  Squares2X2Icon,
  ListBulletIcon,
  AdjustmentsHorizontalIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  UserIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

const ApplicationsPage = memo(() => {
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotification();
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [floatingMessage, setFloatingMessage] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    product_type: 'all',
    search: '',
    date_from: '',
    date_to: '',
    amount_min: '',
    amount_max: '',
    score_min: '',
    score_max: '',
    branch: 'all',
    officer: 'all'
  });
  const [selectedApplications, setSelectedApplications] = useState([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    fetchApplications();
  }, [filters, pagination.page, sortBy, sortOrder]);

  const fetchApplications = useCallback(async () => {
    try {
      setIsLoading(true);
      
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sort_by: sortBy,
        sort_order: sortOrder,
        ...filters
      };
      
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === 'all') {
          delete params[key];
        }
      });
      
      console.log('Attempting to fetch with params:', params);
      
      // Try using fetch directly as a test
      const queryString = new URLSearchParams(params).toString();
      const url = `http://localhost:5001/api/applications?${queryString}`;
      console.log('Fetch URL:', url);
      
      try {
        const fetchResponse = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        });
        console.log('Fetch response:', fetchResponse);
        
        if (fetchResponse.ok) {
          const data = await fetchResponse.json();
          console.log('Fetch data:', data);
          const { applications: apps, pagination: paginationData } = data;
          
          setApplications(apps);
          setPagination(prev => ({
            ...prev,
            total: paginationData.total,
            totalPages: paginationData.totalPages
          }));
          return;
        }
      } catch (fetchError) {
        console.error('Fetch failed:', fetchError);
      }
      
      // Fallback to axios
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
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.limit, sortBy, sortOrder, filters, showError]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchApplications();
      showSuccess('Applications refreshed successfully');
      setFloatingMessage({ type: 'success', message: 'Data refreshed!' });
    } catch (error) {
      showError('Failed to refresh applications');
      setFloatingMessage({ type: 'error', message: 'Refresh failed!' });
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchApplications, showSuccess, showError]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  }, []);

  const handleSort = useCallback((field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [sortBy, sortOrder]);

  const handlePageChange = useCallback((newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  }, []);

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
        return 'text-green-600 bg-green-50 border-green-200';
      case 'REJECTED':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'REVIEW':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'CONDITIONAL':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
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
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({
      status: 'all',
      product_type: 'all',
      search: '',
      date_from: '',
      date_to: '',
      amount_min: '',
      amount_max: '',
      score_min: '',
      score_max: '',
      branch: 'all',
      officer: 'all'
    });
    setPagination(prev => ({ ...prev, page: 1 }));
    setShowAdvancedFilters(false);
  }, []);

  const handleSelectAll = useCallback((checked) => {
    if (checked) {
      setSelectedApplications(applications.map(app => app.id));
    } else {
      setSelectedApplications([]);
    }
  }, [applications]);

  const handleSelectApplication = useCallback((applicationId, checked) => {
    if (checked) {
      setSelectedApplications(prev => [...prev, applicationId]);
    } else {
      setSelectedApplications(prev => prev.filter(id => id !== applicationId));
    }
  }, []);

  const handleBulkAction = (action) => {
    if (selectedApplications.length === 0) {
      showError('Please select applications to perform bulk actions');
      return;
    }
    
    // Set up confirmation dialog
    const actionConfig = {
      approve: {
        title: 'Approve Applications',
        message: `Are you sure you want to approve ${selectedApplications.length} selected applications?`,
        variant: 'default',
        confirmText: 'Approve'
      },
      reject: {
        title: 'Reject Applications',
        message: `Are you sure you want to reject ${selectedApplications.length} selected applications? This action cannot be undone.`,
        variant: 'danger',
        confirmText: 'Reject'
      },
      export: {
        title: 'Export Applications',
        message: `Export ${selectedApplications.length} selected applications to CSV?`,
        variant: 'default',
        confirmText: 'Export'
      }
    };
    
    const config = actionConfig[action];
    if (config) {
      setConfirmAction({ action, config });
      setShowConfirmDialog(true);
    }
  };
  
  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    
    setActionLoading(true);
    setShowConfirmDialog(false);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const { action } = confirmAction;
      switch (action) {
        case 'approve':
          showSuccess(`Successfully approved ${selectedApplications.length} applications`);
          setFloatingMessage({ type: 'success', message: 'Applications approved!' });
          break;
        case 'reject':
          showSuccess(`Successfully rejected ${selectedApplications.length} applications`);
          setFloatingMessage({ type: 'success', message: 'Applications rejected!' });
          break;
        case 'export':
          showSuccess(`Successfully exported ${selectedApplications.length} applications`);
          setFloatingMessage({ type: 'success', message: 'Export completed!' });
          break;
      }
      
      setSelectedApplications([]);
      setShowBulkActions(false);
      fetchApplications();
    } catch (error) {
      showError(`Failed to ${confirmAction.action} applications. Please try again.`);
      setFloatingMessage({ type: 'error', message: 'Action failed!' });
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  const statusOptions = useMemo(() => [
    { value: 'all', label: 'All Statuses' },
    { value: 'REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CONDITIONAL', label: 'Conditional' }
  ], []);

  const productTypeOptions = useMemo(() => [
    { value: 'all', label: 'All Products' },
    { value: 'airtime', label: 'Airtime Advance' },
    { value: 'cash', label: 'Cash Loan' },
    { value: 'device', label: 'Device Finance' },
    { value: 'bnpl', label: 'Buy Now Pay Later' }
  ], []);

  const branchOptions = useMemo(() => [
    { value: 'all', label: 'All Branches' },
    { value: 'nairobi', label: 'Nairobi' },
    { value: 'mombasa', label: 'Mombasa' },
    { value: 'kisumu', label: 'Kisumu' },
    { value: 'nakuru', label: 'Nakuru' }
  ], []);

  const officerOptions = useMemo(() => [
    { value: 'all', label: 'All Officers' },
    { value: 'john_doe', label: 'John Doe' },
    { value: 'jane_smith', label: 'Jane Smith' },
    { value: 'mike_wilson', label: 'Mike Wilson' }
  ], []);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <SkipLink />
      <div id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8 animate-fade-in-up">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="animate-slide-in-left">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Applications Queue</h1>
              <p className="text-gray-600">
                Manage and review loan applications
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 animate-slide-in-right">
              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1 w-fit" role="tablist" aria-label="View mode selection">
                <AccessibleButton
                  onClick={() => setViewMode('table')}
                  variant="ghost"
                  size="sm"
                  className={`p-2 rounded-md transition-all duration-200 ${
                    viewMode === 'table'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  ariaLabel="Switch to table view"
                  role="tab"
                  ariaSelected={viewMode === 'table'}
                >
                  <ListBulletIcon className="w-4 h-4" aria-hidden="true" />
                </AccessibleButton>
                <AccessibleButton
                  onClick={() => setViewMode('grid')}
                  variant="ghost"
                  size="sm"
                  className={`p-2 rounded-md transition-all duration-200 ${
                    viewMode === 'grid'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  ariaLabel="Switch to grid view"
                  role="tab"
                  ariaSelected={viewMode === 'grid'}
                >
                  <Squares2X2Icon className="w-4 h-4" aria-hidden="true" />
                </AccessibleButton>
              </div>
              
              {/* Bulk Actions */}
              {selectedApplications.length > 0 && (
                <div className="relative w-full sm:w-auto" role="toolbar" aria-label="Bulk actions for selected applications">
                  <AccessibleButton
                    onClick={() => setShowBulkActions(!showBulkActions)}
                    variant="primary"
                    className="w-full sm:w-auto justify-center sm:justify-start"
                    ariaLabel={`Bulk actions menu for ${selectedApplications.length} selected applications`}
                    ariaExpanded={showBulkActions}
                    ariaHaspopup="menu"
                  >
                    Bulk Actions ({selectedApplications.length})
                    <ChevronDownIcon className="w-4 h-4 ml-2" aria-hidden="true" />
                  </AccessibleButton>
                  {showBulkActions && (
                    <div className="absolute left-0 sm:right-0 mt-2 w-full sm:w-48 bg-white rounded-md shadow-lg border border-gray-200 z-10" role="menu" aria-label="Bulk actions menu">
                      <div className="py-1">
                        <AccessibleButton
                          onClick={() => handleBulkAction('approve')}
                          variant="ghost"
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          ariaLabel={`Approve ${selectedApplications.length} selected applications`}
                          role="menuitem"
                        >
                          <CheckCircleIcon className="w-4 h-4 inline mr-2" aria-hidden="true" />
                          Approve Selected
                        </AccessibleButton>
                        <AccessibleButton
                          onClick={() => handleBulkAction('reject')}
                          variant="ghost"
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          ariaLabel={`Reject ${selectedApplications.length} selected applications`}
                          role="menuitem"
                        >
                          <XCircleIcon className="w-4 h-4 inline mr-2" aria-hidden="true" />
                          Reject Selected
                        </AccessibleButton>
                        <AccessibleButton
                          onClick={() => handleBulkAction('export')}
                          variant="ghost"
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          ariaLabel={`Export ${selectedApplications.length} selected applications`}
                          role="menuitem"
                        >
                          <ArrowDownTrayIcon className="w-4 h-4 inline mr-2" aria-hidden="true" />
                          Export Selected
                        </AccessibleButton>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <AccessibleButton
                onClick={handleRefresh}
                disabled={isRefreshing}
                loading={isRefreshing}
                ariaLabel="Refresh applications list"
                variant="default"
                className="w-full sm:w-auto justify-center sm:justify-start"
              >
                <ArrowPathIcon className={`w-4 h-4 mr-2 transition-transform duration-300 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </AccessibleButton>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 mb-6 animate-fade-in-up animation-delay-100">
          {/* Basic Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Search */}
            <div className="sm:col-span-2 lg:col-span-2 animate-slide-up animation-delay-100">
              <AccessibleFormField
                label="Search Applications"
                hint="Search by name, email, or application ID"
              >
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                  </div>
                  <Input
                    type="text"
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="pl-10"
                    placeholder="Search by name, email, or ID..."
                    aria-label="Search applications by name, email, or ID"
                  />
                </div>
              </AccessibleFormField>
            </div>
            
            {/* Status Filter */}
            <div className="animate-slide-up animation-delay-200">
              <AccessibleFormField
                label="Filter by Status"
              >
                <Select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  aria-label="Filter applications by status"
                >
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </AccessibleFormField>
            </div>
            
            {/* Product Type Filter */}
            <div className="animate-slide-up animation-delay-300">
              <AccessibleFormField
                label="Filter by Product Type"
              >
                <Select
                  value={filters.product_type}
                  onChange={(e) => handleFilterChange('product_type', e.target.value)}
                  aria-label="Filter applications by product type"
                >
                  {productTypeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </AccessibleFormField>
            </div>
            
            {/* Date From */}
            <div className="animate-slide-up animation-delay-400">
              <AccessibleFormField
                label="Filter from Date"
                hint="Select start date for filtering"
              >
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CalendarIcon className="h-4 w-4 text-gray-400" aria-hidden="true" />
                  </div>
                  <Input
                    type="date"
                    value={filters.date_from}
                    onChange={(e) => handleFilterChange('date_from', e.target.value)}
                    className="pl-10"
                    aria-label="Filter applications from this date"
                  />
                </div>
              </AccessibleFormField>
            </div>
            
            {/* Date To */}
            <div className="animate-slide-up animation-delay-500">
              <AccessibleFormField
                label="Filter to Date"
                hint="Select end date for filtering"
              >
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CalendarIcon className="h-4 w-4 text-gray-400" aria-hidden="true" />
                  </div>
                  <Input
                    type="date"
                    value={filters.date_to}
                    onChange={(e) => handleFilterChange('date_to', e.target.value)}
                    className="pl-10"
                    aria-label="Filter applications to this date"
                  />
                </div>
              </AccessibleFormField>
            </div>
          </div>
          
          {/* Advanced Filters Toggle */}
          <div className="mt-4">
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              <AdjustmentsHorizontalIcon className="w-4 h-4 mr-1" />
              {showAdvancedFilters ? 'Hide' : 'Show'} Advanced Filters
              <ChevronDownIcon className={`w-4 h-4 ml-1 transform transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>
          
          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Amount Range */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Min Amount
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CurrencyDollarIcon className="h-4 w-4 text-gray-400" />
                    </div>
                    <Input
                      type="number"
                      value={filters.amount_min}
                      onChange={(e) => handleFilterChange('amount_min', e.target.value)}
                      className="pl-10"
                      placeholder="0"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Amount
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CurrencyDollarIcon className="h-4 w-4 text-gray-400" />
                    </div>
                    <Input
                      type="number"
                      value={filters.amount_max}
                      onChange={(e) => handleFilterChange('amount_max', e.target.value)}
                      className="pl-10"
                      placeholder="1000000"
                    />
                  </div>
                </div>
                
                {/* Branch Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Branch
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
                    </div>
                    <Select
                      value={filters.branch}
                      onChange={(e) => handleFilterChange('branch', e.target.value)}
                      className="pl-10"
                    >
                      {branchOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                
                {/* Officer Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Loan Officer
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserIcon className="h-4 w-4 text-gray-400" />
                    </div>
                    <Select
                      value={filters.officer}
                      onChange={(e) => handleFilterChange('officer', e.target.value)}
                      className="pl-10"
                    >
                      {officerOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Filter Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 pt-4 border-t border-gray-200">
            <div className="text-sm text-gray-600 text-center sm:text-left">
              Showing {applications.length} of {pagination.total} applications
              {selectedApplications.length > 0 && (
                <span className="ml-2 text-blue-600 font-medium">
                  ({selectedApplications.length} selected)
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Export all filtered results
                  showSuccess('Export started');
                }}
                className="w-full sm:w-auto justify-center"
              >
                <ArrowDownTrayIcon className="w-4 h-4 mr-1" />
                Export All
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={clearFilters}
                className="w-full sm:w-auto justify-center"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </div>

        {/* Applications Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden animate-fade-in-up animation-delay-200">
          {isLoading ? (
            viewMode === 'table' ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applicant</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    <TableLoadingState rows={8} columns={9} />
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6">
                <CardGridLoadingState cards={8} columns={{ sm: 2, lg: 3, xl: 4 }} />
              </div>
            )
          ) : applications.length > 0 ? (
            <>
              {viewMode === 'table' ? (
                /* Table View */
                <div className="overflow-x-auto" role="region" aria-label="Applications table">
                  <table className="min-w-full divide-y divide-gray-200" role="table" aria-label="List of loan applications with their details and status">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 sm:px-6 py-3 text-left" scope="col">
                          <input
                            type="checkbox"
                            checked={selectedApplications.length === applications.length && applications.length > 0}
                            onChange={(e) => handleSelectAll(e.target.checked)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            aria-label="Select all applications"
                          />
                        </th>
                        <th
                          className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                          onClick={() => handleSort('id')}
                        >
                          <span className="hidden sm:inline">Application ID</span>
                          <span className="sm:hidden">App ID</span>
                          {sortBy === 'id' && (
                            <span className="ml-1">
                              {sortOrder === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </th>
                        <th
                          className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                          onClick={() => handleSort('full_name')}
                        >
                          Applicant
                          {sortBy === 'full_name' && (
                            <span className="ml-1">
                              {sortOrder === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </th>
                        <th className="hidden md:table-cell px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Product
                        </th>
                        <th
                          className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                          onClick={() => handleSort('loan_amount')}
                        >
                          Amount
                          {sortBy === 'loan_amount' && (
                            <span className="ml-1">
                              {sortOrder === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </th>
                        <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="hidden lg:table-cell px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Score
                        </th>
                        <th
                          className="hidden lg:table-cell px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                          onClick={() => handleSort('created_at')}
                        >
                          Submitted
                          {sortBy === 'created_at' && (
                            <span className="ml-1">
                              {sortOrder === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </th>
                        <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {applications.map((application, index) => (
                        <ApplicationTableRow
                          key={application.id}
                          application={application}
                          index={index}
                          isSelected={selectedApplications.includes(application.id)}
                          onSelect={handleSelectApplication}
                          formatCurrency={formatCurrency}
                          formatDate={formatDate}
                          getStatusIcon={getStatusIcon}
                          getStatusColor={getStatusColor}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                /* Grid View */
                <div className="p-4 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {applications.map((application, index) => (
                      <div key={application.id} className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 animate-fade-in-up" style={{animationDelay: `${index * 100}ms`}}>
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={selectedApplications.includes(application.id)}
                              onChange={(e) => handleSelectApplication(application.id, e.target.checked)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-3 flex-shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <h3 className="text-sm font-medium text-gray-900 truncate">#{application.id}</h3>
                              <p className="text-xs text-gray-500 truncate">{formatDate(application.created_at)}</p>
                            </div>
                          </div>
                          <div className="relative">
                            <button
                              onClick={() => {
                                // Toggle dropdown for this application
                              }}
                              className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
                            >
                              <EllipsisVerticalIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        
                        <div className="space-y-2 sm:space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900 truncate">{application.full_name}</p>
                            <p className="text-xs text-gray-500 truncate">{application.email}</p>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-zinduka-gold bg-opacity-20 text-zinduka-navy capitalize truncate max-w-[120px]">
                              {application.product_type ? application.product_type.replace('_', ' ') : 'N/A'}
                            </span>
                            <span className="text-sm font-medium text-gray-900 ml-2">
                              {formatCurrency(application.loan_amount)}
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1">
                              {getStatusIcon(application.status)}
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                                getStatusColor(application.status)
                              }`}>
                                {application.status}
                              </span>
                            </div>
                            <Link
                              to={`/staff/applications/${application.id}`}
                              className="text-blue-600 hover:text-blue-800 inline-flex items-center text-xs sm:text-sm"
                            >
                              <EyeIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                              <span className="hidden sm:inline">View</span>
                              <span className="sm:hidden">View</span>
                            </Link>
                          </div>
                          
                          {application.decision && (
                            <div className="text-center pt-2 border-t border-gray-100">
                              <span className={`text-xs sm:text-sm font-medium ${
                                application.decision.score >= 70 ? 'text-green-600' :
                                application.decision.score >= 50 ? 'text-yellow-600' :
                                'text-red-600'
                              }`}>
                                Score: {application.decision.score}/100
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="bg-white px-3 py-3 border-t border-gray-200 sm:px-6">
                  <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
                    {/* Mobile pagination */}
                    <div className="flex justify-between items-center sm:hidden">
                      <button
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                        className="relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ChevronLeftIcon className="h-4 w-4 mr-1" />
                        Prev
                      </button>
                      <span className="text-xs text-gray-700">
                        Page {pagination.page} of {pagination.totalPages}
                      </span>
                      <button
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                        className="relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                        <ChevronRightIcon className="h-4 w-4 ml-1" />
                      </button>
                    </div>
                    
                    {/* Desktop pagination */}
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Showing{' '}
                          <span className="font-medium">
                            {(pagination.page - 1) * pagination.limit + 1}
                          </span>{' '}
                          to{' '}
                          <span className="font-medium">
                            {Math.min(pagination.page * pagination.limit, pagination.total)}
                          </span>{' '}
                          of{' '}
                          <span className="font-medium">{pagination.total}</span>{' '}
                          results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                          <button
                            onClick={() => handlePageChange(pagination.page - 1)}
                            disabled={pagination.page === 1}
                            className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronLeftIcon className="h-5 w-5" />
                          </button>
                          
                          {/* Page numbers */}
                          {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                            const startPage = Math.max(1, Math.min(pagination.totalPages - 4, pagination.page - 2));
                            const pageNum = startPage + i;
                            return (
                              <button
                                key={pageNum}
                                onClick={() => handlePageChange(pageNum)}
                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                  pageNum === pagination.page
                                    ? 'z-10 bg-zinduka-gold bg-opacity-10 border-zinduka-gold text-zinduka-navy'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                          
                          <button
                            onClick={() => handlePageChange(pagination.page + 1)}
                            disabled={pagination.page === pagination.totalPages}
                            className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronRightIcon className="h-5 w-5" />
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* No Applications */
            <div className="p-4 sm:p-8 text-center">
              <div className="mx-auto w-16 h-16 sm:w-24 sm:h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                <DocumentTextIcon className="w-8 h-8 sm:w-12 sm:h-12 text-gray-400" />
              </div>
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                No Applications Found
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4 px-4">
                No applications match your current search criteria.
              </p>
              <Button
                onClick={clearFilters}
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
              >
                <FunnelIcon className="w-4 h-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </div>
      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showConfirmDialog}
        title={confirmAction?.config?.title}
        message={confirmAction?.config?.message}
        variant={confirmAction?.config?.variant}
        confirmText={confirmAction?.config?.confirmText}
        onConfirm={executeConfirmedAction}
        onCancel={() => {
          setShowConfirmDialog(false);
          setConfirmAction(null);
        }}
        isLoading={actionLoading}
      />

      {/* Floating Feedback */}
      <FloatingFeedback
        isVisible={!!floatingMessage}
        type={floatingMessage?.type}
        message={floatingMessage?.message}
        onHide={() => setFloatingMessage(null)}
        position="bottom-right"
      />
    </div>
  );
});

export default ApplicationsPage;