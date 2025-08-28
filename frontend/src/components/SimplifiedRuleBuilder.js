import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  PlusIcon,
  TrashIcon,
  CheckIcon,
  XMarkIcon,
  LightBulbIcon,
  CogIcon,
  ArrowRightIcon,
  Bars3Icon
} from '@heroicons/react/24/outline';

// Predefined rule templates for common scenarios
const RULE_TEMPLATES = {
  'high-income-approval': {
    name: 'High Income Auto Approval',
    description: 'Automatically approve applications from high-income applicants',
    icon: '💰',
    category: 'Approval',
    conditions: [
      { field: 'monthly_income', operator: 'greater_than', value: '10000', label: 'Monthly income is greater than $10,000' }
    ],
    actions: [
      { type: 'auto_approve', label: 'Automatically approve application', data: { reason: 'High income applicant' } }
    ]
  },
  'low-amount-approval': {
    name: 'Small Loan Auto Approval',
    description: 'Automatically approve small loan amounts for employed applicants',
    icon: '✅',
    category: 'Approval',
    conditions: [
      { field: 'loan_amount', operator: 'less_than', value: '25000', label: 'Loan amount is less than $25,000' },
      { field: 'employment_status', operator: 'equals', value: 'employed', label: 'Employment status is employed' }
    ],
    actions: [
      { type: 'auto_approve', label: 'Automatically approve application', data: { reason: 'Low risk small loan' } }
    ]
  },
  'excellent-credit-approval': {
    name: 'Excellent Credit Auto Approval',
    description: 'Fast-track approval for applicants with excellent credit scores',
    icon: '⭐',
    category: 'Approval',
    conditions: [
      { field: 'credit_score', operator: 'greater_equal', value: '750', label: 'Credit score is 750 or higher' },
      { field: 'debt_to_income_ratio', operator: 'less_than', value: '0.3', label: 'Debt-to-income ratio is less than 30%' }
    ],
    actions: [
      { type: 'auto_approve', label: 'Automatically approve application', data: { reason: 'Excellent credit profile' } },
      { type: 'set_priority', label: 'Set high priority for processing', data: { priority: 'high' } }
    ]
  },
  'stable-employment-approval': {
    name: 'Stable Employment Approval',
    description: 'Approve applicants with long-term stable employment',
    icon: '🏢',
    category: 'Approval',
    conditions: [
      { field: 'years_employed', operator: 'greater_equal', value: '3', label: 'Employed for 3+ years' },
      { field: 'monthly_income', operator: 'greater_than', value: '5000', label: 'Monthly income above $5,000' },
      { field: 'employment_status', operator: 'equals', value: 'employed', label: 'Currently employed' }
    ],
    actions: [
      { type: 'auto_approve', label: 'Automatically approve application', data: { reason: 'Stable employment history' } }
    ]
  },
  'high-risk-rejection': {
    name: 'High Risk Auto Rejection',
    description: 'Automatically reject high-risk applications',
    icon: '⚠️',
    category: 'Rejection',
    conditions: [
      { field: 'loan_to_income_ratio', operator: 'greater_than', value: '10', label: 'Loan-to-income ratio is greater than 10x' }
    ],
    actions: [
      { type: 'auto_reject', label: 'Automatically reject application', data: { reason: 'High loan-to-income ratio' } }
    ]
  },
  'poor-credit-rejection': {
    name: 'Poor Credit Auto Rejection',
    description: 'Reject applications with very poor credit scores',
    icon: '📉',
    category: 'Rejection',
    conditions: [
      { field: 'credit_score', operator: 'less_than', value: '500', label: 'Credit score below 500' }
    ],
    actions: [
      { type: 'auto_reject', label: 'Automatically reject application', data: { reason: 'Credit score too low' } }
    ]
  },
  'excessive-debt-rejection': {
    name: 'Excessive Debt Rejection',
    description: 'Reject applications with unsustainable debt levels',
    icon: '💳',
    category: 'Rejection',
    conditions: [
      { field: 'debt_to_income_ratio', operator: 'greater_than', value: '0.6', label: 'Debt-to-income ratio above 60%' }
    ],
    actions: [
      { type: 'auto_reject', label: 'Automatically reject application', data: { reason: 'Excessive existing debt' } }
    ]
  },
  'unemployed-rejection': {
    name: 'Unemployment Auto Rejection',
    description: 'Reject applications from unemployed applicants',
    icon: '🚫',
    category: 'Rejection',
    conditions: [
      { field: 'employment_status', operator: 'equals', value: 'unemployed', label: 'Currently unemployed' }
    ],
    actions: [
      { type: 'auto_reject', label: 'Automatically reject application', data: { reason: 'No current employment' } }
    ]
  },
  'manual-review': {
    name: 'Manual Review Required',
    description: 'Flag applications that need manual review',
    icon: '👁️',
    category: 'Review',
    conditions: [
      { field: 'credit_score', operator: 'less_than', value: '650', label: 'Credit score is less than 650' }
    ],
    actions: [
      { type: 'require_review', label: 'Require manual review', data: { priority: 'high', reason: 'Low credit score' } }
    ]
  },
  'borderline-credit-review': {
    name: 'Borderline Credit Review',
    description: 'Review applications with marginal credit scores',
    icon: '🔍',
    category: 'Review',
    conditions: [
      { field: 'credit_score', operator: 'greater_equal', value: '600', label: 'Credit score 600 or above' },
      { field: 'credit_score', operator: 'less_than', value: '700', label: 'Credit score below 700' }
    ],
    actions: [
      { type: 'require_review', label: 'Require manual review', data: { priority: 'medium', reason: 'Borderline credit score' } }
    ]
  },
  'self-employed-review': {
    name: 'Self-Employed Review',
    description: 'Review applications from self-employed individuals',
    icon: '👤',
    category: 'Review',
    conditions: [
      { field: 'employment_status', operator: 'equals', value: 'self_employed', label: 'Self-employed status' }
    ],
    actions: [
      { type: 'require_review', label: 'Require manual review', data: { priority: 'medium', reason: 'Self-employed income verification needed' } },
      { type: 'assign_reviewer', label: 'Assign to specialist reviewer', data: { reviewer_type: 'self_employed_specialist' } }
    ]
  },
  'large-loan-review': {
    name: 'Large Loan Amount Review',
    description: 'Review applications for large loan amounts',
    icon: '💰',
    category: 'Review',
    conditions: [
      { field: 'loan_amount', operator: 'greater_than', value: '100000', label: 'Loan amount above $100,000' }
    ],
    actions: [
      { type: 'require_review', label: 'Require manual review', data: { priority: 'high', reason: 'Large loan amount requires additional verification' } },
      { type: 'set_priority', label: 'Set high priority', data: { priority: 'high' } }
    ]
  }
};

// Available fields with user-friendly labels
const AVAILABLE_FIELDS = [
  { name: 'monthly_income', label: 'Monthly Income', type: 'number', format: 'currency' },
  { name: 'loan_amount', label: 'Loan Amount', type: 'number', format: 'currency' },
  { name: 'credit_score', label: 'Credit Score', type: 'number' },
  { name: 'employment_status', label: 'Employment Status', type: 'select', options: ['employed', 'self_employed', 'unemployed'] },
  { name: 'loan_to_income_ratio', label: 'Loan-to-Income Ratio', type: 'number' },
  { name: 'debt_to_income_ratio', label: 'Debt-to-Income Ratio', type: 'number' },
  { name: 'years_employed', label: 'Years Employed', type: 'number' }
];

// Available operators with user-friendly labels
const OPERATORS = {
  'equals': { label: 'equals', symbol: '=' },
  'greater_than': { label: 'is greater than', symbol: '>' },
  'less_than': { label: 'is less than', symbol: '<' },
  'greater_equal': { label: 'is greater than or equal to', symbol: '≥' },
  'less_equal': { label: 'is less than or equal to', symbol: '≤' },
  'contains': { label: 'contains', symbol: '∋' },
  'in': { label: 'is one of', symbol: '∈' }
};

// Available actions with user-friendly labels and smart defaults
const ACTIONS = {
  'auto_approve': { 
    label: 'Auto Approve', 
    icon: '✅', 
    color: 'green',
    description: 'Automatically approve the application',
    defaultData: { reason: 'Meets approval criteria' },
    configFields: [
      { name: 'reason', label: 'Approval Reason', type: 'text', placeholder: 'Enter reason for approval' }
    ]
  },
  'auto_reject': { 
    label: 'Auto Reject', 
    icon: '❌', 
    color: 'red',
    description: 'Automatically reject the application',
    defaultData: { reason: 'Does not meet approval criteria' },
    configFields: [
      { name: 'reason', label: 'Rejection Reason', type: 'text', placeholder: 'Enter reason for rejection' }
    ]
  },
  'require_review': { 
    label: 'Require Review', 
    icon: '👁️', 
    color: 'yellow',
    description: 'Flag application for manual review',
    defaultData: { priority: 'medium', reason: 'Requires manual assessment' },
    configFields: [
      { name: 'priority', label: 'Review Priority', type: 'select', options: ['low', 'medium', 'high'], placeholder: 'Select priority level' },
      { name: 'reason', label: 'Review Reason', type: 'text', placeholder: 'Enter reason for review' }
    ]
  },
  'set_priority': { 
    label: 'Set Priority', 
    icon: '⭐', 
    color: 'blue',
    description: 'Set processing priority for the application',
    defaultData: { priority: 'high' },
    configFields: [
      { name: 'priority', label: 'Priority Level', type: 'select', options: ['low', 'medium', 'high'], placeholder: 'Select priority level' }
    ]
  },
  'assign_reviewer': { 
    label: 'Assign Reviewer', 
    icon: '👤', 
    color: 'purple',
    description: 'Assign application to a specific reviewer',
    defaultData: { reviewer_type: 'general' },
    configFields: [
      { name: 'reviewer_type', label: 'Reviewer Type', type: 'select', options: ['general', 'senior', 'specialist', 'self_employed_specialist'], placeholder: 'Select reviewer type' },
      { name: 'reviewer_id', label: 'Specific Reviewer (Optional)', type: 'text', placeholder: 'Enter reviewer ID or leave blank for auto-assignment' }
    ]
  }
};

// Sortable Condition Item Component
const SortableConditionItem = ({ condition, index, onUpdate, onRemove, canRemove }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: condition.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.2 }}
      className={`bg-blue-50 border border-blue-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 group ${isDragging ? 'shadow-lg scale-105' : ''}`}
    >
      <div className="flex items-start gap-3">
        <motion.button
          {...attributes}
          {...listeners}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="mt-2 p-2 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing rounded-lg hover:bg-blue-100 transition-all duration-200"
        >
          <Bars3Icon className="h-4 w-4" />
        </motion.button>
        
        <div className="flex-1 grid md:grid-cols-3 gap-3">
          <select
            value={condition.field_name}
            onChange={(e) => onUpdate(index, 'field_name', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-blue-300 transition-colors duration-200"
          >
            <option value="">Select field</option>
            {AVAILABLE_FIELDS.map(field => (
              <option key={field.name} value={field.name}>{field.label}</option>
            ))}
          </select>
          
          <select
            value={condition.operator}
            onChange={(e) => onUpdate(index, 'operator', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-blue-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!condition.field_name}
          >
            <option value="">Select operator</option>
            {Object.entries(OPERATORS).map(([key, op]) => (
              <option key={key} value={key}>{op.label}</option>
            ))}
          </select>
          
          <input
            type="text"
            value={condition.value}
            onChange={(e) => onUpdate(index, 'value', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-blue-300 transition-colors duration-200"
            placeholder="Enter value"
          />
        </div>
        
        {canRemove && (
          <motion.button
            onClick={() => onRemove(index)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="mt-2 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
          >
            <TrashIcon className="h-4 w-4" />
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};

// Sortable Action Item Component
const SortableActionItem = ({ action, index, onUpdate, onRemove, canRemove }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: action.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const actionInfo = ACTIONS[action.action_type];

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.2 }}
      className={`bg-purple-50 border border-purple-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 group ${isDragging ? 'shadow-lg scale-105' : ''}`}
    >
      <div className="flex items-start gap-3">
        <motion.button
          {...attributes}
          {...listeners}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="mt-2 p-2 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing rounded-lg hover:bg-purple-100 transition-all duration-200"
        >
          <Bars3Icon className="h-4 w-4" />
        </motion.button>
        
        <div className="flex-1 space-y-3">
          <select
            value={action.action_type}
            onChange={(e) => onUpdate(index, 'action_type', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 hover:border-purple-300 transition-colors duration-200"
          >
            <option value="">Select action</option>
            {Object.entries(ACTIONS).map(([key, actionType]) => (
              <option key={key} value={key}>{actionType.label}</option>
            ))}
          </select>
          
          {actionInfo && (
            <>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>{actionInfo.icon}</span>
                <span className="font-medium">{actionInfo.label}</span>
                <span className="text-gray-500">- {actionInfo.description}</span>
              </div>
              
              {/* Configuration Fields */}
              {actionInfo.configFields && actionInfo.configFields.length > 0 && (
                <div className="space-y-2 pl-4 border-l-2 border-purple-200">
                  <div className="text-xs font-medium text-purple-700 uppercase tracking-wide">Configuration</div>
                  {actionInfo.configFields.map((field) => (
                    <div key={field.name}>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        {field.label}
                      </label>
                      {field.type === 'select' ? (
                        <select
                          value={action.action_data?.[field.name] || ''}
                          onChange={(e) => onUpdate(index, `data_${field.name}`, e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 hover:border-purple-300 transition-colors duration-200"
                        >
                          <option value="">{field.placeholder}</option>
                          {field.options.map((option) => (
                            <option key={option} value={option}>
                              {option.charAt(0).toUpperCase() + option.slice(1)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={action.action_data?.[field.name] || ''}
                          onChange={(e) => onUpdate(index, `data_${field.name}`, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 hover:border-purple-300 transition-colors duration-200"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        
        {canRemove && (
          <motion.button
            onClick={() => onRemove(index)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="mt-2 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
          >
            <TrashIcon className="h-4 w-4" />
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};

const SimplifiedRuleBuilder = ({ onSave, onCancel, editingRule = null }) => {
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showTemplates, setShowTemplates] = useState(!editingRule);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [rule, setRule] = useState({
    name: '',
    description: '',
    priority: 100,
    is_active: true,
    conditions: [],
    actions: []
  });

  // Drag and drop sensors
  const lastProcessedRuleId = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Memoize the editing rule data to prevent unnecessary re-renders
  const stableEditingRule = useMemo(() => {
    if (!editingRule || !editingRule.id) return null;
    return {
      id: editingRule.id,
      name: editingRule.name,
      description: editingRule.description || '',
      priority: editingRule.priority || 100,
      is_active: editingRule.is_active,
      workflow_conditions: editingRule.workflow_conditions || [],
      workflow_actions: editingRule.workflow_actions || []
    };
  }, [editingRule]);

  useEffect(() => {
    if (stableEditingRule && lastProcessedRuleId.current !== stableEditingRule.id) {
      lastProcessedRuleId.current = stableEditingRule.id;
      setRule({
        name: stableEditingRule.name,
        description: stableEditingRule.description,
        priority: stableEditingRule.priority,
        is_active: stableEditingRule.is_active,
        conditions: stableEditingRule.workflow_conditions.map((c, index) => ({
          ...c,
          id: c.id || `condition-${Date.now()}-${index}`
        })),
        actions: stableEditingRule.workflow_actions.map((a, index) => ({
          ...a,
          id: a.id || `action-${Date.now()}-${index}`
        }))
      });
      setShowTemplates(false);
    }
  }, [stableEditingRule]);

  const handleTemplateSelect = (templateKey) => {
    const template = RULE_TEMPLATES[templateKey];
    setRule({
      name: template.name,
      description: template.description,
      priority: 100,
      is_active: true,
      conditions: template.conditions.map((c, index) => ({
        id: `condition-${Date.now()}-${index}`,
        field_name: c.field,
        operator: c.operator,
        value: c.value,
        condition_group: 0
      })),
      actions: template.actions.map((a, index) => ({
        id: `action-${Date.now()}-${index}`,
        action_type: a.type,
        action_data: a.data
      }))
    });
    setSelectedTemplate(templateKey);
    setShowTemplates(false);
  };

  const addCondition = () => {
    setRule(prev => ({
      ...prev,
      conditions: [...prev.conditions, {
        id: `condition-${Date.now()}-${Math.random()}`,
        field_name: '',
        operator: '',
        value: '',
        condition_group: 0
      }]
    }));
  };

  const updateCondition = (index, field, value) => {
    setRule(prev => ({
      ...prev,
      conditions: prev.conditions.map((condition, i) => 
        i === index ? { ...condition, [field]: value } : condition
      )
    }));
  };

  const removeCondition = (index) => {
    setRule(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index)
    }));
  };

  // Smart action suggestions based on conditions
  const getSmartActionSuggestions = () => {
    const suggestions = [];
    
    // Analyze conditions to suggest appropriate actions
    const hasHighIncome = rule.conditions.some(c => 
      c.field_name === 'monthly_income' && c.operator === 'greater_than' && parseInt(c.value) >= 8000
    );
    const hasGoodCredit = rule.conditions.some(c => 
      c.field_name === 'credit_score' && c.operator === 'greater_equal' && parseInt(c.value) >= 700
    );
    const hasPoorCredit = rule.conditions.some(c => 
      c.field_name === 'credit_score' && c.operator === 'less_than' && parseInt(c.value) <= 600
    );
    const hasHighDebt = rule.conditions.some(c => 
      c.field_name === 'debt_to_income_ratio' && c.operator === 'greater_than' && parseFloat(c.value) >= 0.5
    );
    const isUnemployed = rule.conditions.some(c => 
      c.field_name === 'employment_status' && c.operator === 'equals' && c.value === 'unemployed'
    );
    const isLargeLoan = rule.conditions.some(c => 
      c.field_name === 'loan_amount' && c.operator === 'greater_than' && parseInt(c.value) >= 75000
    );
    
    if (hasHighIncome && hasGoodCredit) {
      suggestions.push({ type: 'auto_approve', reason: 'High income + good credit profile' });
    } else if (hasPoorCredit || isUnemployed || hasHighDebt) {
      suggestions.push({ type: 'auto_reject', reason: 'High risk factors detected' });
    } else if (isLargeLoan) {
      suggestions.push({ type: 'require_review', reason: 'Large loan amount needs review' });
      suggestions.push({ type: 'set_priority', reason: 'High-value application' });
    } else {
      suggestions.push({ type: 'require_review', reason: 'Standard review process' });
    }
    
    return suggestions;
  };

  const addAction = () => {
    setRule(prev => ({
      ...prev,
      actions: [...prev.actions, {
        id: `action-${Date.now()}-${Math.random()}`,
        action_type: '',
        action_data: {}
      }]
    }));
  };

  const addSmartAction = (actionType) => {
    const actionInfo = ACTIONS[actionType];
    setRule(prev => ({
      ...prev,
      actions: [...prev.actions, {
        id: `action-${Date.now()}-${Math.random()}`,
        action_type: actionType,
        action_data: { ...actionInfo.defaultData }
      }]
    }));
  };

  const updateAction = (index, field, value) => {
    setRule(prev => ({
      ...prev,
      actions: prev.actions.map((action, i) => {
        if (i === index) {
          if (field === 'action_type' && value && ACTIONS[value]) {
            // Apply smart defaults when action type changes
            return {
              ...action,
              [field]: value,
              action_data: { ...ACTIONS[value].defaultData }
            };
          } else if (field.startsWith('data_')) {
            // Handle action data field updates
            const dataField = field.replace('data_', '');
            return {
              ...action,
              action_data: {
                ...action.action_data,
                [dataField]: value
              }
            };
          }
          return { ...action, [field]: value };
        }
        return action;
      })
    }));
  };

  const removeAction = (index) => {
    setRule(prev => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index)
    }));
  };

  const formatValue = (field, value) => {
    const fieldInfo = AVAILABLE_FIELDS.find(f => f.name === field);
    if (fieldInfo?.format === 'currency') {
      return `$${parseInt(value).toLocaleString()}`;
    }
    return value;
  };

  const getFieldLabel = (fieldName) => {
    const field = AVAILABLE_FIELDS.find(f => f.name === fieldName);
    return field ? field.label : fieldName;
  };

  const getOperatorLabel = (operator) => {
    return OPERATORS[operator]?.label || operator;
  };

  const getActionLabel = (actionType) => {
    return ACTIONS[actionType]?.label || actionType;
  };

  const handleSave = () => {
    const ruleData = {
      ...rule,
      workflow_conditions: rule.conditions,
      workflow_actions: rule.actions
    };
    onSave(ruleData);
  };

  // Drag and drop handlers
  const handleConditionDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setRule(prev => {
        const oldIndex = prev.conditions.findIndex(item => item.id === active.id);
        const newIndex = prev.conditions.findIndex(item => item.id === over.id);

        return {
          ...prev,
          conditions: arrayMove(prev.conditions, oldIndex, newIndex)
        };
      });
    }
  };

  const handleActionDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setRule(prev => {
        const oldIndex = prev.actions.findIndex(item => item.id === active.id);
        const newIndex = prev.actions.findIndex(item => item.id === over.id);

        return {
          ...prev,
          actions: arrayMove(prev.actions, oldIndex, newIndex)
        };
      });
    }
  };

  // Memoize filtered templates to prevent infinite re-renders
  const filteredTemplates = useMemo(() => {
    return Object.entries(RULE_TEMPLATES).filter(([key, template]) => 
      selectedCategory === 'All' || template.category === selectedCategory
    );
  }, [selectedCategory]);

  // Track the last processed editingRule ID to prevent infinite loops

  const isValid = rule.name && rule.conditions.length > 0 && rule.actions.length > 0 &&
    rule.conditions.every(c => c.field_name && c.operator && c.value) &&
    rule.actions.every(a => a.action_type);

  if (showTemplates) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-lg max-w-4xl mx-auto sm:mx-4 lg:mx-auto"
      >
        <div className="p-4 sm:p-6 border-b">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Choose a Rule Template</h2>
              <p className="text-gray-600 mt-1">Start with a pre-built template or create from scratch</p>
            </div>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {['All', 'Approval', 'Rejection', 'Review'].map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category}
                <span className="ml-2 text-xs opacity-75">
                  ({category === 'All' 
                    ? Object.keys(RULE_TEMPLATES).length 
                    : Object.values(RULE_TEMPLATES).filter(t => t.category === category).length
                  })
                </span>
              </button>
            ))}
          </div>

          {/* Templates Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {filteredTemplates.map(([key, template], index) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ scale: 1.02, y: -4, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleTemplateSelect(key)}
                className="p-5 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-all duration-300 group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-purple-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10">
                  <div className="flex items-start gap-4">
                    <motion.span 
                      className="text-3xl"
                      whileHover={{ scale: 1.2, rotate: 5 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      {template.icon}
                    </motion.span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors">{template.name}</h3>
                        <span className={`px-3 py-1 text-xs rounded-full font-medium ${
                          template.category === 'Approval' ? 'bg-green-100 text-green-700 border border-green-200' :
                          template.category === 'Rejection' ? 'bg-red-100 text-red-700 border border-red-200' :
                          'bg-yellow-100 text-yellow-700 border border-yellow-200'
                        }`}>
                          {template.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-4 leading-relaxed">{template.description}</p>
                      <div className="flex flex-wrap gap-2">
                        <motion.span 
                          whileHover={{ scale: 1.05 }}
                          className="text-xs font-medium text-blue-700 bg-blue-100 px-3 py-1 rounded-full border border-blue-200"
                        >
                          {template.conditions.length} condition{template.conditions.length !== 1 ? 's' : ''}
                        </motion.span>
                        <motion.span 
                          whileHover={{ scale: 1.05 }}
                          className="text-xs font-medium text-purple-700 bg-purple-100 px-3 py-1 rounded-full border border-purple-200"
                        >
                          {template.actions.length} action{template.actions.length !== 1 ? 's' : ''}
                        </motion.span>
                      </div>
                    </div>
                    <motion.div
                      className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      whileHover={{ x: 5 }}
                    >
                      <ArrowRightIcon className="h-5 w-5 text-blue-500" />
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* No templates message */}
          {filteredTemplates.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>No templates found in this category.</p>
            </div>
          )}

          <div className="border-t pt-6">
            <button
              onClick={() => setShowTemplates(false)}
              className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors flex items-center justify-center gap-2"
            >
              <CogIcon className="h-5 w-5" />
              Create Custom Rule from Scratch
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-lg max-w-4xl mx-auto sm:mx-4 lg:mx-auto"
    >
      <div className="p-4 sm:p-6 border-b">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {editingRule ? 'Edit Rule' : 'Create New Rule'}
            </h2>
            {selectedTemplate && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-gray-500">Based on:</span>
                <span className="text-sm font-medium text-blue-600">
                  {RULE_TEMPLATES[selectedTemplate].name}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!editingRule && (
              <button
                onClick={() => setShowTemplates(true)}
                className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm"
              >
                <LightBulbIcon className="h-4 w-4" />
                Templates
              </button>
            )}
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Rule Name *
            </label>
            <div className="relative">
              <input
                type="text"
                value={rule.name}
                onChange={(e) => setRule(prev => ({ ...prev, name: e.target.value }))}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all duration-200 ${
                  rule.name ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
                }`}
                placeholder="Enter a descriptive rule name"
              />
              {rule.name && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2"
                >
                  <CheckIcon className="h-5 w-5 text-green-500" />
                </motion.div>
              )}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Priority Level
            </label>
            <div className="relative">
              <select
                value={rule.priority}
                onChange={(e) => setRule(prev => ({ ...prev, priority: parseInt(e.target.value) || 0 }))}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 hover:border-blue-300 transition-all duration-200 appearance-none bg-white"
              >
                <option value={1}>🔴 High Priority (1) - Processed first</option>
                <option value={50}>🟡 Medium Priority (50) - Standard processing</option>
                <option value={100}>🟢 Low Priority (100) - Processed last</option>
              </select>
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Description
          </label>
          <div className="relative">
            <textarea
              value={rule.description}
              onChange={(e) => setRule(prev => ({ ...prev, description: e.target.value }))}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all duration-200 resize-none ${
                rule.description ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
              }`}
              rows={2}
              placeholder="Describe when this rule should be applied"
              maxLength={500}
            />
            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
              {rule.description.length}/500
            </div>
          </div>
        </motion.div>

        {/* Rule Logic Preview */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200"
        >
          <div className="flex items-center gap-2 mb-4">
            <LightBulbIcon className="h-5 w-5 text-yellow-500" />
            <h3 className="text-lg font-semibold text-gray-900">Rule Logic Preview</h3>
          </div>
          <div className="space-y-4">
            {rule.conditions.length > 0 ? (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-blue-100 rounded-lg p-4 border-l-4 border-blue-500"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-bold text-blue-700 bg-blue-200 px-2 py-1 rounded">IF</span>
                  <span className="text-sm text-blue-600">All conditions must be true:</span>
                </div>
                <div className="ml-2 space-y-2">
                  {rule.conditions.map((condition, index) => (
                    <motion.div 
                      key={index} 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="flex items-center gap-2 text-sm"
                    >
                      {index > 0 && (
                        <span className="text-blue-600 font-semibold bg-blue-200 px-2 py-1 rounded text-xs">AND</span>
                      )}
                      <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm">
                        <span className="font-semibold text-gray-800">{getFieldLabel(condition.field_name)}</span>
                        <span className="text-blue-600 font-medium">{getOperatorLabel(condition.operator)}</span>
                        <span className="font-semibold text-gray-800 bg-gray-100 px-2 py-1 rounded">{formatValue(condition.field_name, condition.value)}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="bg-gray-100 rounded-lg p-4 border-2 border-dashed border-gray-300">
                <div className="text-center text-gray-500">
                  <CogIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <div className="text-sm italic">No conditions defined yet</div>
                  <div className="text-xs text-gray-400 mt-1">Add conditions to specify when this rule should trigger</div>
                </div>
              </div>
            )}
            
            {rule.actions.length > 0 ? (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
                className="bg-purple-100 rounded-lg p-4 border-l-4 border-purple-500"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-bold text-purple-700 bg-purple-200 px-2 py-1 rounded">THEN</span>
                  <span className="text-sm text-purple-600">Execute these actions:</span>
                </div>
                <div className="ml-2 space-y-2">
                  {rule.actions.map((action, index) => (
                    <motion.div 
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="flex items-center gap-2 text-sm"
                    >
                      {index > 0 && (
                        <span className="text-purple-600 font-semibold bg-purple-200 px-2 py-1 rounded text-xs">AND</span>
                      )}
                      <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm">
                        <span className="font-semibold text-gray-800">{getActionLabel(action.action_type)}</span>
                        {action.action_data && Object.keys(action.action_data).length > 0 && (
                          <div className="text-gray-600 text-xs bg-gray-100 px-2 py-1 rounded">
                            {Object.entries(action.action_data).map(([key, value]) => `${key}: ${value}`).join(', ')}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="bg-gray-100 rounded-lg p-4 border-2 border-dashed border-gray-300">
                <div className="text-center text-gray-500">
                  <CogIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <div className="text-sm italic">No actions defined yet</div>
                  <div className="text-xs text-gray-400 mt-1">Add actions to specify what should happen when conditions are met</div>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Conditions */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">When (Conditions)</h3>
            <motion.button
              onClick={addCondition}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200"
            >
              <PlusIcon className="h-4 w-4" />
              Add Condition
            </motion.button>
          </div>
          
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleConditionDragEnd}
          >
            <SortableContext
              items={rule.conditions.map(c => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <AnimatePresence>
                {rule.conditions.map((condition, index) => (
                  <SortableConditionItem
                    key={condition.id}
                    condition={condition}
                    index={index}
                    updateCondition={updateCondition}
                    removeCondition={removeCondition}
                    canRemove={rule.conditions.length > 1}
                  />
                ))}
              </AnimatePresence>
            </SortableContext>
          </DndContext>

          {rule.conditions.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>No conditions added yet. Click "Add Condition" to get started.</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Then (Actions)</h3>
            <motion.button
              onClick={addAction}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200"
            >
              <PlusIcon className="h-4 w-4" />
              Add Action
            </motion.button>
          </div>
          
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleActionDragEnd}
          >
            <SortableContext
              items={rule.actions.map(a => a.id)}
              strategy={verticalListSortingStrategy}
            >
              <AnimatePresence>
                {rule.actions.map((action, index) => (
                  <SortableActionItem
                    key={action.id}
                    action={action}
                    index={index}
                    updateAction={updateAction}
                    removeAction={removeAction}
                    canRemove={rule.actions.length > 1}
                  />
                ))}
              </AnimatePresence>
            </SortableContext>
          </DndContext>

          {rule.actions.length === 0 && (
            <div className="text-center py-8">
              {rule.conditions.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-gray-500">
                    <LightBulbIcon className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                    <p className="font-medium">Smart Action Suggestions</p>
                    <p className="text-sm">Based on your conditions, here are recommended actions:</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {getSmartActionSuggestions(rule.conditions).map((suggestion, index) => (
                      <motion.button
                        key={index}
                        onClick={() => addSmartAction(suggestion.type)}
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border-2 border-dashed transition-all duration-200 shadow-sm hover:shadow-md ${
                          suggestion.type === 'auto_approve' ? 'border-green-300 text-green-700 hover:bg-green-50 hover:border-green-400' :
                          suggestion.type === 'auto_reject' ? 'border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400' :
                          suggestion.type === 'require_review' ? 'border-yellow-300 text-yellow-700 hover:bg-yellow-50 hover:border-yellow-400' :
                          'border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400'
                        }`}
                      >
                        <span className="mr-2">{ACTIONS[suggestion.type]?.icon}</span>
                        {ACTIONS[suggestion.type]?.label}
                      </motion.button>
                    ))}
                  </div>
                  <div className="text-xs text-gray-400">
                    Or click "Add Action" to choose manually
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">
                  <p>No actions added yet. Click "Add Action" to get started.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Active Toggle */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="is_active"
            checked={rule.is_active}
            onChange={(e) => setRule(prev => ({ ...prev, is_active: e.target.checked }))}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
            Rule is active (will be executed automatically)
          </label>
        </div>
      </div>

      <div className="p-6 border-t bg-gray-50 flex justify-end gap-3">
        <motion.button
          onClick={onCancel}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium"
        >
          Cancel
        </motion.button>
        <motion.button
          onClick={handleSave}
          disabled={!isValid}
          whileHover={isValid ? { scale: 1.02 } : {}}
          whileTap={isValid ? { scale: 0.98 } : {}}
          className={`px-6 py-2 rounded-lg flex items-center gap-2 font-medium transition-all duration-200 ${
            isValid
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          <CheckIcon className="h-4 w-4" />
          {editingRule ? 'Update Rule' : 'Create Rule'}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default SimplifiedRuleBuilder;