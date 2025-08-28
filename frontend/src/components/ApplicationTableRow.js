import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { EyeIcon, EllipsisVerticalIcon } from '@heroicons/react/24/outline';
import Badge from './Badge';

const ApplicationTableRow = memo(({
  application,
  index,
  isSelected,
  onSelect,
  formatCurrency,
  formatDate,
  getStatusIcon,
  getStatusColor
}) => {
  return (
    <tr 
      className="hover:bg-gray-50 transition-colors duration-200 animate-fade-in-up" 
      style={{animationDelay: `${index * 50}ms`}}
    >
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(application.id, e.target.checked)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
      </td>
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        {application.id}
      </td>
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
        <div>
          <div className="text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
            {application.full_name}
          </div>
          <div className="text-sm text-gray-500 truncate max-w-[120px] sm:max-w-none">
            {application.email}
          </div>
        </div>
      </td>
      <td className="hidden md:table-cell px-3 sm:px-6 py-4 whitespace-nowrap">
        <Badge variant="secondary" className="capitalize">
          {application.product_type ? application.product_type.replace('_', ' ') : 'N/A'}
        </Badge>
      </td>
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {formatCurrency(application.loan_amount)}
      </td>
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
        <div className="flex items-center space-x-1 sm:space-x-2">
          <span className="hidden sm:inline">{getStatusIcon(application.status)}</span>
          <Badge 
            variant={
              application.status === 'approved' ? 'success' :
              application.status === 'rejected' ? 'destructive' :
              application.status === 'pending' ? 'warning' :
              'default'
            }
            className="text-xs sm:text-sm"
          >
            <span className="hidden sm:inline">{application.status}</span>
            <span className="sm:hidden">{application.status.charAt(0).toUpperCase()}</span>
          </Badge>
        </div>
      </td>
      <td className="hidden lg:table-cell px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {application.decision ? (
          <span className={`font-medium ${
            application.decision.score >= 70 ? 'text-green-600' :
            application.decision.score >= 50 ? 'text-yellow-600' :
            'text-red-600'
          }`}>
            {application.decision.score}/100
          </span>
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </td>
      <td className="hidden lg:table-cell px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {formatDate(application.created_at)}
      </td>
      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex items-center space-x-1 sm:space-x-2">
          <Link
            to={`/staff/applications/${application.id}`}
            className="text-blue-600 hover:text-blue-800 inline-flex items-center text-xs sm:text-sm"
          >
            <EyeIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            <span className="hidden sm:inline">View</span>
            <span className="sm:hidden">View</span>
          </Link>
          <div className="relative hidden sm:block">
            <button
              onClick={() => {
                // Toggle dropdown for this application
              }}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
            >
              <EllipsisVerticalIcon className="w-4 h-4" />
            </button>
            {/* Dropdown menu would go here */}
          </div>
        </div>
      </td>
    </tr>
  );
});

ApplicationTableRow.displayName = 'ApplicationTableRow';

export default ApplicationTableRow;