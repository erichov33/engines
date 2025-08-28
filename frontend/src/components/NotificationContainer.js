import React, { memo, useMemo } from 'react';
import { useNotification } from '../contexts/NotificationContext';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { ButtonSpinner } from './LoadingSpinner';
import { ActionNotification } from './EnhancedNotifications';

const NotificationContainer = memo(() => {
  const { notifications, removeNotification } = useNotification();

  const getNotificationIcon = useMemo(() => (type) => {
    const iconClasses = "w-6 h-6";
    
    switch (type) {
      case 'success':
        return <CheckCircleIcon className={`${iconClasses} text-green-500`} />;
      case 'error':
        return <XCircleIcon className={`${iconClasses} text-red-500`} />;
      case 'warning':
        return <ExclamationTriangleIcon className={`${iconClasses} text-yellow-500`} />;
      case 'loading':
        return <ButtonSpinner className="w-6 h-6 text-zinduka-navy" />;
      default:
        return <InformationCircleIcon className={`${iconClasses} text-zinduka-navy`} />;
    }
  }, []);

  const getNotificationStyles = useMemo(() => (type) => {
    const baseClasses = "border-l-4";
    
    switch (type) {
      case 'success':
        return `${baseClasses} border-green-500 bg-green-50`;
      case 'error':
        return `${baseClasses} border-red-500 bg-red-50`;
      case 'warning':
        return `${baseClasses} border-yellow-500 bg-yellow-50`;
      case 'loading':
        return `${baseClasses} border-zinduka-navy bg-zinduka-navy bg-opacity-5`;
      default:
        return `${baseClasses} border-zinduka-navy bg-zinduka-navy bg-opacity-5`;
    }
  }, []);

  if (notifications.length === 0) return null;

  const NotificationItem = ({ notification, onDismiss }) => (
    <div
      className={`
        ${getNotificationStyles(notification.type)}
        rounded-md shadow-lg p-4 transition-all duration-300 ease-in-out
        transform translate-x-0 opacity-100
        animate-slide-in-right
      `}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          {getNotificationIcon(notification.type)}
        </div>
        
        <div className="ml-3 flex-1">
          {notification.title && (
            <h4 className="text-sm font-medium text-gray-900 mb-1">
              {notification.title}
            </h4>
          )}
          <p className="text-sm text-gray-700">
            {notification.message}
          </p>
          
          {notification.action && (
            <div className="mt-2">
              <button
                onClick={notification.action.onClick}
                className="text-sm font-medium text-zinduka-navy hover:text-zinduka-navy hover:opacity-80 focus:outline-none focus:underline"
              >
                {notification.action.label}
              </button>
            </div>
          )}
        </div>
        
        {notification.type !== 'loading' && (
          <div className="ml-4 flex-shrink-0">
            <button
              onClick={onDismiss}
              className="inline-flex text-gray-400 hover:text-gray-600 focus:outline-none focus:text-gray-600 transition-colors duration-200"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
      
      {/* Progress bar for timed notifications */}
      {notification.duration > 0 && notification.type !== 'loading' && (
        <div className="mt-2 w-full bg-gray-200 rounded-full h-1">
          <div 
            className="bg-current h-1 rounded-full transition-all ease-linear"
            style={{
              animation: `shrink ${notification.duration}ms linear forwards`,
              width: '100%'
            }}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-full">
      {notifications.map((notification) => (
        notification.actions || notification.progress !== undefined ? (
          <ActionNotification
            key={notification.id}
            type={notification.type}
            title={notification.title}
            message={notification.message}
            actions={notification.actions}
            progress={notification.progress}
            onDismiss={() => removeNotification(notification.id)}
            autoClose={notification.duration > 0}
            duration={notification.duration}
          />
        ) : (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onDismiss={() => removeNotification(notification.id)}
          />
        )
      ))}
      
      {/* Clear all button when there are multiple notifications */}
      {notifications.length > 1 && (
        <div className="flex justify-end mt-2">
          <button
            onClick={() => notifications.forEach(n => removeNotification(n.id))}
            className="text-xs text-gray-500 hover:text-gray-700 focus:outline-none focus:underline"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
});

// Add custom CSS for animations (you might want to add this to your global CSS)
const styles = `
  @keyframes slide-in-right {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes shrink {
    from {
      width: 100%;
    }
    to {
      width: 0%;
    }
  }
  
  .animate-slide-in-right {
    animation: slide-in-right 0.3s ease-out;
  }
`;

// Inject styles if not already present
if (typeof document !== 'undefined' && !document.getElementById('notification-styles')) {
  const styleSheet = document.createElement('style');
  styleSheet.id = 'notification-styles';
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);
}

export default NotificationContainer;