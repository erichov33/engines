import React, { useState, memo } from 'react';
import { motion } from 'framer-motion';
import {
  SparklesIcon,
  HeartIcon,
  StarIcon,
  BoltIcon,
  FireIcon,
  SunIcon,
  MoonIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline';

// Import enhanced components
import { 
  EnhancedButton, 
  EnhancedCard, 
  EnhancedInput, 
  EnhancedStatusBadge, 
  EnhancedSkeleton 
} from './EnhancedInteractions';
import { 
  ActionNotification, 
  ConfirmationDialog, 
  StatusIndicator, 
  FloatingFeedback 
} from './EnhancedNotifications';
import { 
  EnhancedInput as FormInput, 
  EnhancedSearchInput, 
  EnhancedSelect, 
  EnhancedTextarea 
} from './EnhancedForms';
import { 
  EnhancedTable, 
  EnhancedPagination 
} from './EnhancedTable';

// UI Showcase Component
export const UIShowcase = memo(() => {
  const [activeTab, setActiveTab] = useState('buttons');
  const [showNotification, setShowNotification] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [showFloatingFeedback, setShowFloatingFeedback] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    country: '',
    message: ''
  });
  const [tableData] = useState([
    { id: 1, name: 'John Doe', email: 'john@example.com', status: 'active', role: 'Admin' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', status: 'inactive', role: 'User' },
    { id: 3, name: 'Bob Johnson', email: 'bob@example.com', status: 'pending', role: 'Editor' },
    { id: 4, name: 'Alice Brown', email: 'alice@example.com', status: 'active', role: 'User' },
    { id: 5, name: 'Charlie Wilson', email: 'charlie@example.com', status: 'active', role: 'Admin' }
  ]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const tabs = [
    { id: 'buttons', label: 'Buttons & Cards', icon: SparklesIcon },
    { id: 'forms', label: 'Form Elements', icon: PencilIcon },
    { id: 'notifications', label: 'Notifications', icon: BoltIcon },
    { id: 'tables', label: 'Tables & Data', icon: FireIcon },
    { id: 'loading', label: 'Loading States', icon: SunIcon }
  ];

  const tableColumns = [
    { accessor: 'name', header: 'Name', sortable: true },
    { accessor: 'email', header: 'Email', sortable: true },
    { 
      accessor: 'status', 
      header: 'Status', 
      sortable: true,
      cell: (row) => (
        <EnhancedStatusBadge 
          status={row.status} 
          text={row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        />
      )
    },
    { accessor: 'role', header: 'Role', sortable: true }
  ];

  const tableActions = [
    {
      label: 'View',
      icon: <EyeIcon className="w-4 h-4" />,
      onClick: (row) => console.log('View:', row)
    },
    {
      label: 'Edit',
      icon: <PencilIcon className="w-4 h-4" />,
      onClick: (row) => console.log('Edit:', row)
    },
    {
      label: 'Delete',
      icon: <TrashIcon className="w-4 h-4" />,
      onClick: (row) => console.log('Delete:', row)
    }
  ];

  const countryOptions = [
    { value: 'us', label: 'United States' },
    { value: 'ca', label: 'Canada' },
    { value: 'uk', label: 'United Kingdom' },
    { value: 'de', label: 'Germany' },
    { value: 'fr', label: 'France' },
    { value: 'jp', label: 'Japan' },
    { value: 'au', label: 'Australia' }
  ];

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'buttons':
        return (
          <div className="space-y-8">
            {/* Enhanced Buttons */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Enhanced Buttons</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <EnhancedButton variant="primary" size="sm">
                  <SparklesIcon className="w-4 h-4 mr-2" />
                  Primary
                </EnhancedButton>
                <EnhancedButton variant="secondary" size="md">
                  <HeartIcon className="w-4 h-4 mr-2" />
                  Secondary
                </EnhancedButton>
                <EnhancedButton variant="success" size="lg">
                  <StarIcon className="w-5 h-5 mr-2" />
                  Success
                </EnhancedButton>
                <EnhancedButton variant="danger" disabled>
                  <BoltIcon className="w-4 h-4 mr-2" />
                  Disabled
                </EnhancedButton>
              </div>
            </div>

            {/* Enhanced Cards */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Enhanced Cards</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <EnhancedCard className="p-6">
                  <div className="flex items-center mb-4">
                    <FireIcon className="w-8 h-8 text-red-500 mr-3" />
                    <h4 className="text-lg font-semibold">Performance</h4>
                  </div>
                  <p className="text-gray-600 mb-4">
                    Monitor your application's performance with real-time metrics and analytics.
                  </p>
                  <EnhancedButton variant="primary" size="sm" className="w-full">
                    View Details
                  </EnhancedButton>
                </EnhancedCard>

                <EnhancedCard className="p-6">
                  <div className="flex items-center mb-4">
                    <SunIcon className="w-8 h-8 text-yellow-500 mr-3" />
                    <h4 className="text-lg font-semibold">Analytics</h4>
                  </div>
                  <p className="text-gray-600 mb-4">
                    Get insights into user behavior and application usage patterns.
                  </p>
                  <EnhancedButton variant="secondary" size="sm" className="w-full">
                    Learn More
                  </EnhancedButton>
                </EnhancedCard>

                <EnhancedCard className="p-6">
                  <div className="flex items-center mb-4">
                    <MoonIcon className="w-8 h-8 text-blue-500 mr-3" />
                    <h4 className="text-lg font-semibold">Security</h4>
                  </div>
                  <p className="text-gray-600 mb-4">
                    Advanced security features to protect your data and users.
                  </p>
                  <EnhancedButton variant="success" size="sm" className="w-full">
                    Configure
                  </EnhancedButton>
                </EnhancedCard>
              </div>
            </div>

            {/* Status Badges */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Status Badges</h3>
              <div className="flex flex-wrap gap-3">
                <EnhancedStatusBadge status="active" text="Active" />
                <EnhancedStatusBadge status="inactive" text="Inactive" />
                <EnhancedStatusBadge status="pending" text="Pending" />
                <EnhancedStatusBadge status="approved" text="Approved" />
                <EnhancedStatusBadge status="rejected" text="Rejected" />
                <EnhancedStatusBadge status="processing" text="Processing" />
              </div>
            </div>
          </div>
        );

      case 'forms':
        return (
          <div className="space-y-8">
            <h3 className="text-lg font-semibold mb-4">Enhanced Form Elements</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <FormInput
                  label="Full Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  icon={<UserIcon className="w-5 h-5" />}
                  placeholder="Enter your full name"
                  required
                />
                
                <FormInput
                  type="email"
                  label="Email Address"
                  value={formData.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  icon={<EnvelopeIcon className="w-5 h-5" />}
                  placeholder="Enter your email"
                  success={formData.email.includes('@') ? 'Valid email format' : undefined}
                  error={formData.email && !formData.email.includes('@') ? 'Invalid email format' : undefined}
                  required
                />
                
                <FormInput
                  type="tel"
                  label="Phone Number"
                  value={formData.phone}
                  onChange={(e) => handleFormChange('phone', e.target.value)}
                  icon={<PhoneIcon className="w-5 h-5" />}
                  placeholder="Enter your phone number"
                />
                
                <EnhancedSelect
                  label="Country"
                  value={formData.country}
                  onChange={(value) => handleFormChange('country', value)}
                  options={countryOptions}
                  placeholder="Select your country"
                  required
                />
              </div>
              
              <div className="space-y-6">
                <EnhancedSearchInput
                  placeholder="Search anything..."
                  value={formData.search || ''}
                  onChange={(e) => handleFormChange('search', e.target.value)}
                  onClear={() => handleFormChange('search', '')}
                />
                
                <EnhancedTextarea
                  label="Message"
                  value={formData.message}
                  onChange={(e) => handleFormChange('message', e.target.value)}
                  placeholder="Enter your message"
                  rows={6}
                  maxLength={500}
                  required
                />
                
                <div className="flex space-x-4">
                  <EnhancedButton variant="primary" className="flex-1">
                    Submit Form
                  </EnhancedButton>
                  <EnhancedButton variant="outline" className="flex-1">
                    Reset
                  </EnhancedButton>
                </div>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-8">
            <h3 className="text-lg font-semibold mb-4">Notification System</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h4 className="font-medium">Trigger Notifications</h4>
                <div className="space-y-3">
                  <EnhancedButton 
                    variant="success" 
                    className="w-full"
                    onClick={() => setShowNotification(true)}
                  >
                    Show Action Notification
                  </EnhancedButton>
                  
                  <EnhancedButton 
                    variant="primary" 
                    className="w-full"
                    onClick={() => setShowDialog(true)}
                  >
                    Show Confirmation Dialog
                  </EnhancedButton>
                  
                  <EnhancedButton 
                    variant="secondary" 
                    className="w-full"
                    onClick={() => setShowFloatingFeedback(true)}
                  >
                    Show Floating Feedback
                  </EnhancedButton>
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="font-medium">Status Indicators</h4>
                <div className="space-y-3">
                  <StatusIndicator status="loading" message="Processing request..." />
                  <StatusIndicator status="success" message="Operation completed" />
                  <StatusIndicator status="error" message="Something went wrong" />
                  <StatusIndicator status="warning" message="Please review" />
                </div>
              </div>
            </div>
            
            {/* Notification Components */}
            {showNotification && (
              <ActionNotification
                type="success"
                title="Success!"
                message="Your action has been completed successfully."
                actions={[
                  { label: 'Undo', variant: 'outline', onClick: () => console.log('Undo') },
                  { label: 'View Details', variant: 'primary', onClick: () => console.log('View') }
                ]}
                onDismiss={() => setShowNotification(false)}
              />
            )}
            
            <ConfirmationDialog
              isOpen={showDialog}
              title="Confirm Action"
              message="Are you sure you want to proceed with this action? This cannot be undone."
              variant="danger"
              confirmText="Yes, proceed"
              cancelText="Cancel"
              onConfirm={() => {
                setShowDialog(false);
                setShowFloatingFeedback(true);
              }}
              onCancel={() => setShowDialog(false)}
            />
            
            <FloatingFeedback
              isVisible={showFloatingFeedback}
              type="success"
              message="Action confirmed successfully!"
              onHide={() => setShowFloatingFeedback(false)}
            />
          </div>
        );

      case 'tables':
        return (
          <div className="space-y-8">
            <h3 className="text-lg font-semibold mb-4">Enhanced Table</h3>
            
            <EnhancedTable
              columns={tableColumns}
              data={tableData}
              searchable
              filterable
              selectable
              actions={tableActions}
              onRowClick={(row) => console.log('Row clicked:', row)}
              pagination={
                <EnhancedPagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(tableData.length / pageSize)}
                  totalItems={tableData.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                />
              }
            />
          </div>
        );

      case 'loading':
        return (
          <div className="space-y-8">
            <h3 className="text-lg font-semibold mb-4">Loading States</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium">Card Skeletons</h4>
                <EnhancedSkeleton type="card" />
                <EnhancedSkeleton type="card" />
              </div>
              
              <div className="space-y-4">
                <h4 className="font-medium">Text Skeletons</h4>
                <EnhancedSkeleton type="text" />
                <EnhancedSkeleton type="text" width="75%" />
                <EnhancedSkeleton type="text" width="50%" />
              </div>
              
              <div className="space-y-4">
                <h4 className="font-medium">Avatar Skeletons</h4>
                <div className="flex space-x-3">
                  <EnhancedSkeleton type="avatar" size="sm" />
                  <EnhancedSkeleton type="avatar" size="md" />
                  <EnhancedSkeleton type="avatar" size="lg" />
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium mb-4">Loading Table</h4>
              <EnhancedTable
                columns={tableColumns}
                data={[]}
                isLoading={true}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Enhanced UI Components
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            A comprehensive showcase of enhanced UI components with micro-interactions, 
            animations, and modern design patterns.
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          className="flex flex-wrap justify-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
        >
          <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <motion.button
                  key={tab.id}
                  className={`
                    flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200
                    ${activeTab === tab.id
                      ? 'bg-white text-zinduka-navy shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }
                  `}
                  onClick={() => setActiveTab(tab.id)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="bg-white rounded-xl shadow-lg p-8"
        >
          {renderTabContent()}
        </motion.div>
      </div>
    </div>
  );
});

UIShowcase.displayName = 'UIShowcase';

export default UIShowcase;