import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import {
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  UserIcon,
  CurrencyDollarIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

const ApplicationCard = memo(({ 
  application, 
  formatCurrency, 
  formatDate, 
  getStatusIcon, 
  getStatusColor,
  onSelect,
  isSelected 
}) => {
  const handleSelectChange = (e) => {
    onSelect(application.id, e.target.checked);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={handleSelectChange}
              className="h-4 w-4 text-zinduka-navy focus:ring-zinduka-gold border-gray-300 rounded"
            />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {application.first_name} {application.last_name}
              </h3>
              <p className="text-sm text-gray-600">
                ID: {application.id}
              </p>
            </div>
          </div>
          <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
            getStatusColor(application.status)
          }`}>
            {getStatusIcon(application.status)}
            <span className="ml-1">{application.status}</span>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <CurrencyDollarIcon className="w-4 h-4 mr-2" />
            <span>{formatCurrency(application.amount)}</span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <UserIcon className="w-4 h-4 mr-2" />
            <span>{application.product_type}</span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <CalendarIcon className="w-4 h-4 mr-2" />
            <span>{formatDate(application.created_at)}</span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium">Phone:</span>
            <span className="ml-1">{application.phone}</span>
          </div>
        </div>
        
        {application.decision && (
          <div className="text-center pt-2 border-t border-gray-100">
            <span className={`text-sm font-medium ${
              application.decision.score >= 70 ? 'text-green-600' :
              application.decision.score >= 50 ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              Score: {application.decision.score}/100
            </span>
          </div>
        )}
        
        <div className="mt-4 flex justify-end">
          <Link
            to={`/staff/applications/${application.id}`}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-zinduka-navy bg-zinduka-gold bg-opacity-10 hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2 transition-colors duration-200"
          >
            <EyeIcon className="w-4 h-4 mr-2" />
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
});

ApplicationCard.displayName = 'ApplicationCard';

export default ApplicationCard;