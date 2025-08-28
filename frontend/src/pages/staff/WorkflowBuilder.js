import React, { useState, useEffect, useCallback } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import { handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import SimplifiedRuleBuilder from '../../components/SimplifiedRuleBuilder';
import {
  PlusIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const WorkflowBuilder = () => {
  const { showSuccess, showError } = useNotification();
  const [rules, setRules] = useState([]);
  const [fields, setFields] = useState([]);
  const [operators, setOperators] = useState([]);
  const [actionTypes, setActionTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingRule, setIsCreatingRule] = useState(false);
  const [isDeletingRule, setIsDeletingRule] = useState(null);
  const [isTogglingRule, setIsTogglingRule] = useState(null);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [showRuleBuilder, setShowRuleBuilder] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [expandedRules, setExpandedRules] = useState(new Set());


  const fetchRules = useCallback(async () => {
    try {
      const response = await fetch('/api/workflows/rules', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) {
        if (response.status === 500) {
          const errorData = await response.json();
          if (errorData.error?.includes('workflow_rules') || errorData.error?.includes('schema cache')) {
            showError('Workflow tables not found. Please set up the database tables first. Check the WORKFLOW_SETUP_GUIDE.md file in the backend folder.');
            return;
          }
        }
        throw new Error('Failed to fetch rules');
      }
      const data = await response.json();
      setRules(data.rules || []);
    } catch (error) {
      handleAPIError(error, showError);
    }
  }, [showError]);

  const fetchFields = useCallback(async () => {
    try {
      const response = await fetch('/api/workflows/fields', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch fields');
      const data = await response.json();
      setFields(data.fields || []);
    } catch (error) {
      handleAPIError(error, showError);
    }
  }, [showError]);

  const fetchOperators = useCallback(async () => {
    try {
      const response = await fetch('/api/workflows/operators', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch operators');
      const data = await response.json();
      setOperators(data.operators || []);
    } catch (error) {
      handleAPIError(error, showError);
    }
  }, [showError]);

  const fetchActionTypes = useCallback(async () => {
    try {
      const response = await fetch('/api/workflows/actions', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch action types');
      const data = await response.json();
      setActionTypes(data.actionTypes || []);
    } catch (error) {
      handleAPIError(error, showError);
    }
  }, [showError]);

  const fetchInitialData = useCallback(async (isRetry = false) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await Promise.all([
        fetchRules(),
        fetchFields(),
        fetchOperators(),
        fetchActionTypes()
      ]);
      
      setRetryCount(0);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      setError(error.message || 'Failed to load workflow data');
      
      if (!isRetry) {
        showError('Failed to load workflow data. You can retry or refresh the page.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [fetchRules, fetchFields, fetchOperators, fetchActionTypes, showError]);

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
    fetchInitialData(true);
  }, [fetchInitialData]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const handleCreateRule = useCallback(() => {
    setEditingRule(null);
    setShowRuleBuilder(true);
  }, []);

  const handleEditRule = useCallback((rule) => {
    setEditingRule(rule);
    setShowRuleBuilder(true);
  }, []);

  const handleDeleteRule = useCallback(async (ruleId) => {
    if (!window.confirm('Are you sure you want to delete this rule? This action cannot be undone.')) return;
    
    try {
      setIsDeletingRule(ruleId);
      
      const response = await fetch(`/api/workflows/rules/${ruleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) throw new Error('Failed to delete rule');
      
      showSuccess('Rule deleted successfully');
      await fetchRules();
    } catch (error) {
      handleAPIError(error, 'Failed to delete rule');
    } finally {
      setIsDeletingRule(null);
    }
  }, [showSuccess, fetchRules]);

  const handleToggleRule = useCallback(async (ruleId) => {
    try {
      setIsTogglingRule(ruleId);
      const response = await fetch(`/api/workflows/rules/${ruleId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) throw new Error('Failed to toggle rule');
      
      showSuccess('Rule status updated');
      await fetchRules();
    } catch (error) {
      handleAPIError(error, showError);
    } finally {
      setIsTogglingRule(null);
    }
  }, [showSuccess, showError, fetchRules]);





  const handleSaveRule = async (ruleData) => {
    try {
      setIsCreatingRule(true);
      
      const url = editingRule 
        ? `/api/workflows/rules/${editingRule.id}`
        : '/api/workflows/rules';
      
      const method = editingRule ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: ruleData.name,
          description: ruleData.description,
          priority: ruleData.priority,
          is_active: ruleData.is_active,
          conditions: ruleData.workflow_conditions.filter(c => c.field_name && c.operator && c.value),
          actions: ruleData.workflow_actions.filter(a => a.action_type)
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 500 && errorData.error?.includes('workflow_rules')) {
          throw new Error('Database tables not found. Please run the workflow setup script in the backend.');
        }
        throw new Error(errorData.error || 'Failed to save rule');
      }
      
      showSuccess(editingRule ? 'Rule updated successfully' : 'Rule created successfully');
      setShowRuleBuilder(false);
      setEditingRule(null);
      await fetchRules();
    } catch (error) {
      handleAPIError(error, showError);
    } finally {
      setIsCreatingRule(false);
    }
  };

  const handleCancelRuleBuilder = () => {
    setShowRuleBuilder(false);
    setEditingRule(null);
  };







  const toggleRuleExpansion = (ruleId) => {
    setExpandedRules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(ruleId)) {
        newSet.delete(ruleId);
      } else {
        newSet.add(ruleId);
      }
      return newSet;
    });
  };



  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Enhanced Header Section */}
        <div className="mb-6 sm:mb-8 lg:mb-12">
          <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between lg:space-y-0">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2 lg:mb-3">
                Workflow Builder
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-gray-600 max-w-2xl mx-auto lg:mx-0">
                Create intelligent automation rules to streamline your loan application processing workflow
              </p>
            </div>
            <div className="flex justify-center lg:justify-end items-center space-x-3 sm:space-x-4">
              <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border flex-1 sm:flex-none text-center">
                <div className="text-xl sm:text-2xl font-bold text-blue-600">{rules.length}</div>
                <div className="text-xs sm:text-sm text-gray-500">Total Rules</div>
              </div>
              <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border flex-1 sm:flex-none text-center">
                <div className="text-xl sm:text-2xl font-bold text-green-600">
                  {rules.filter(rule => rule.is_active).length}
                </div>
                <div className="text-xs sm:text-sm text-gray-500">Enabled</div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center justify-between">
          <button
            onClick={handleCreateRule}
            disabled={isCreatingRule}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 sm:px-6 py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 flex items-center justify-center gap-2 sm:gap-3 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Create new workflow rule"
          >
            {isCreatingRule ? (
              <>
                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span className="hidden sm:inline">Creating Rule...</span>
                <span className="sm:hidden">Creating...</span>
              </>
            ) : (
              <>
                <PlusIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Create New Rule</span>
                <span className="sm:hidden">New Rule</span>
              </>
            )}
          </button>
          
          <div className="flex items-center justify-center sm:justify-end gap-3">
            <div className="text-xs sm:text-sm text-gray-500 text-center sm:text-left">
              {rules.filter(rule => rule.is_active).length} of {rules.length} rules active
            </div>
          </div>
        </div>



        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-red-800 mb-1">
                  Failed to load workflow data
                </h3>
                <p className="text-sm text-red-700 mb-3">
                  {error}
                  {retryCount > 0 && (
                    <span className="block mt-1 text-xs">
                      Retry attempt {retryCount} of 3
                    </span>
                  )}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={handleRetry}
                    disabled={isLoading || retryCount >= 3}
                    className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded-lg border border-red-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                        Retrying...
                      </>
                    ) : (
                      'Try Again'
                    )}
                  </button>
                  <button
                    onClick={() => setError(null)}
                    className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Rules List */}
        <div className="grid gap-6">
        {rules.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="mx-auto h-24 w-24 text-gray-300 mb-6">
              <svg className="h-24 w-24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No automation rules yet</h3>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              Create your first workflow rule to automate loan application processing and improve efficiency
            </p>
            <button
              onClick={handleCreateRule}
              className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 flex items-center gap-3 mx-auto shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            >
              <PlusIcon className="h-6 w-6" />
              Create Your First Rule
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            {rules.map((rule, index) => (
              <div 
                key={rule.id} 
                className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
                role="article"
                aria-label={`Workflow rule: ${rule.name}`}
              >
              <div className="p-4 sm:p-6">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 truncate">{rule.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${
                          rule.is_active 
                            ? 'bg-green-100 text-green-800 border border-green-200' 
                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                        }`}>
                          <div className={`w-2 h-2 rounded-full mr-1 sm:mr-2 ${
                            rule.is_active ? 'bg-green-500' : 'bg-gray-400'
                          }`}></div>
                          {rule.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          Priority {rule.priority}
                        </span>
                      </div>
                    </div>
                    {rule.description && (
                      <p className="text-gray-600 mb-4 leading-relaxed">{rule.description}</p>
                    )}
                    
                    {/* Rule Summary */}
                    <div className="flex items-center gap-6 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <span className="font-medium">{rule.workflow_conditions?.length || 0}</span>
                        <span>condition{(rule.workflow_conditions?.length || 0) !== 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-medium">{rule.workflow_actions?.length || 0}</span>
                        <span>action{(rule.workflow_actions?.length || 0) !== 1 ? 's' : ''}</span>
                      </div>
                      <span>Created {new Date(rule.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:ml-6">
                    <button
                      onClick={() => toggleRuleExpansion(rule.id)}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors self-start sm:self-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                      aria-label={expandedRules.has(rule.id) ? `Collapse details for ${rule.name}` : `Expand details for ${rule.name}`}
                      aria-expanded={expandedRules.has(rule.id)}
                    >
                      {expandedRules.has(rule.id) ? (
                        <ChevronUpIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      )}
                    </button>
                    
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleToggleRule(rule.id)}
                        disabled={isTogglingRule === rule.id}
                        className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 flex-1 sm:flex-none disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                          rule.is_active
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                            : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                        }`}
                        aria-label={`${rule.is_active ? 'Disable' : 'Enable'} rule ${rule.name}`}
                      >
                        {isTogglingRule === rule.id ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                            <span>{rule.is_active ? 'Disabling...' : 'Enabling...'}</span>
                          </div>
                        ) : (
                          rule.is_active ? 'Disable' : 'Enable'
                        )}
                      </button>
                      
                      <button
                        onClick={() => handleEditRule(rule)}
                        className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-all duration-200 flex-1 sm:flex-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        aria-label={`Edit rule ${rule.name}`}
                      >
                        Edit
                      </button>
                      
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        disabled={isDeletingRule === rule.id}
                        className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-all duration-200 flex-1 sm:flex-none disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                        aria-label={`Delete rule ${rule.name}`}
                      >
                        {isDeletingRule === rule.id ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                            <span>Deleting...</span>
                          </div>
                        ) : (
                          'Delete'
                        )}
                      </button>
                    </div>
                  </div>
                </div>

      </div>

                {/* Expanded Details */}
                {expandedRules.has(rule.id) && (
                  <div className="mt-4 sm:mt-6 border-t pt-4 sm:pt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Conditions */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3 text-sm sm:text-base">Conditions</h4>
                        <div className="space-y-2">
                          {rule.workflow_conditions?.map((condition, index) => (
                            <div key={index} className="bg-gray-50 p-2 sm:p-3 rounded-lg text-xs sm:text-sm">
                              <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                                <span className="font-medium">{condition.field_name}</span>
                                <span className="text-gray-500">{condition.operator}</span>
                                <span className="font-medium break-all">{condition.value}</span>
                                {condition.condition_group > 0 && (
                                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded whitespace-nowrap">
                                    Group {condition.condition_group}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Actions */}
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3 text-sm sm:text-base">Actions</h4>
                        <div className="space-y-2">
                          {rule.workflow_actions?.map((action, index) => (
                            <div key={index} className="bg-gray-50 p-2 sm:p-3 rounded-lg text-xs sm:text-sm">
                              <div className="font-medium">{action.action_type}</div>
                              {action.action_data && Object.keys(action.action_data).length > 0 && (
                                <div className="mt-1 text-gray-600">
                                  {Object.entries(action.action_data).map(([key, value]) => (
                                    <div key={key} className="break-words">
                                      <span className="capitalize">{key}:</span> {value}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        </div>

        {/* SimplifiedRuleBuilder Modal */}
        {showRuleBuilder && (
          <SimplifiedRuleBuilder
            isOpen={showRuleBuilder}
            onClose={handleCancelRuleBuilder}
            onSave={handleSaveRule}
            editingRule={editingRule}
            fields={fields}
            operators={operators}
            actionTypes={actionTypes}
          />
        )}
      </div>
    </div>
  );
};

export default WorkflowBuilder;