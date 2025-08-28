import React, { memo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronUpIcon,
  ChevronDownIcon,
  ArrowsUpDownIcon,
  EllipsisHorizontalIcon,
  ArrowPathIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { EnhancedSearchInput } from './EnhancedForms';

// Enhanced Table Component with animations and interactions
export const EnhancedTable = memo(({ 
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = 'No data available',
  onRowClick,
  onSort,
  sortColumn,
  sortDirection,
  pagination,
  searchable = false,
  filterable = false,
  selectable = false,
  actions = [],
  className = '',
  rowClassName = '',
  headerClassName = '',
  bodyClassName = '',
  containerClassName = '',
  stickyHeader = false,
  highlightOnHover = true,
  striped = true,
  compact = false,
  rounded = true,
  bordered = true,
  showShadow = true,
  ...props
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRows, setSelectedRows] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState(columns.map(col => col.accessor));
  const [isColumnMenuOpen, setIsColumnMenuOpen] = useState(false);
  const [activeRowIndex, setActiveRowIndex] = useState(null);
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(null);
  const tableRef = useRef(null);
  const columnMenuRef = useRef(null);
  const actionsMenuRef = useRef(null);

  // Handle outside clicks for menus
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target)) {
        setIsColumnMenuOpen(false);
      }
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target)) {
        setIsActionsMenuOpen(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter data based on search term
  const filteredData = searchTerm
    ? data.filter(row => {
        return columns.some(column => {
          const value = row[column.accessor];
          if (value === null || value === undefined) return false;
          return String(value).toLowerCase().includes(searchTerm.toLowerCase());
        });
      })
    : data;

  // Handle row selection
  const handleSelectRow = (rowId) => {
    setSelectedRows(prev => {
      if (prev.includes(rowId)) {
        return prev.filter(id => id !== rowId);
      } else {
        return [...prev, rowId];
      }
    });
  };

  // Handle select all rows
  const handleSelectAll = () => {
    if (selectedRows.length === filteredData.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(filteredData.map(row => row.id));
    }
  };

  // Handle column visibility toggle
  const toggleColumnVisibility = (accessor) => {
    setVisibleColumns(prev => {
      if (prev.includes(accessor)) {
        return prev.filter(col => col !== accessor);
      } else {
        return [...prev, accessor];
      }
    });
  };

  // Handle sort
  const handleSort = (column) => {
    if (!column.sortable) return;
    
    const newDirection = 
      sortColumn === column.accessor && sortDirection === 'asc' ? 'desc' : 'asc';
    
    onSort?.(column.accessor, newDirection);
  };

  // Get sort icon
  const getSortIcon = (column) => {
    if (!column.sortable) return null;
    
    if (sortColumn === column.accessor) {
      return sortDirection === 'asc' 
        ? <ChevronUpIcon className="w-4 h-4" /> 
        : <ChevronDownIcon className="w-4 h-4" />;
    }
    
    return <ArrowsUpDownIcon className="w-4 h-4 opacity-30" />;
  };

  // Get container classes
  const getContainerClasses = () => {
    let classes = 'relative overflow-hidden';
    
    if (rounded) classes += ' rounded-lg';
    if (showShadow) classes += ' shadow-sm';
    if (bordered) classes += ' border border-gray-200';
    
    return `${classes} ${containerClassName}`;
  };

  // Get table classes
  const getTableClasses = () => {
    let classes = 'w-full table-auto';
    
    if (compact) classes += ' text-sm';
    
    return `${classes} ${className}`;
  };

  // Get header classes
  const getHeaderClasses = () => {
    let classes = 'bg-gray-50 text-left text-gray-700 font-medium';
    
    if (stickyHeader) classes += ' sticky top-0 z-10';
    if (bordered) classes += ' border-b border-gray-200';
    
    return `${classes} ${headerClassName}`;
  };

  // Get row classes
  const getRowClasses = (index, isSelected) => {
    let classes = 'transition-colors duration-150';
    
    if (striped && index % 2 === 1) classes += ' bg-gray-50';
    if (isSelected) classes += ' bg-blue-50';
    if (bordered) classes += ' border-b border-gray-200';
    if (highlightOnHover) classes += ' hover:bg-blue-50';
    if (onRowClick) classes += ' cursor-pointer';
    
    return `${classes} ${rowClassName}`;
  };

  // Get cell classes
  const getCellClasses = (column) => {
    let classes = 'px-4 py-3';
    
    if (column.align === 'center') classes += ' text-center';
    if (column.align === 'right') classes += ' text-right';
    
    return classes;
  };

  return (
    <div className={getContainerClasses()}>
      {/* Table Controls */}
      {(searchable || filterable || selectable) && (
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center space-x-4">
            {/* Search */}
            {searchable && (
              <div className="w-64">
                <EnhancedSearchInput
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClear={() => setSearchTerm('')}
                  placeholder="Search..."
                />
              </div>
            )}
            
            {/* Column Visibility */}
            {filterable && (
              <div className="relative" ref={columnMenuRef}>
                <motion.button
                  type="button"
                  className="flex items-center space-x-1 px-3 py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  onClick={() => setIsColumnMenuOpen(!isColumnMenuOpen)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <FunnelIcon className="w-4 h-4" />
                  <span>Columns</span>
                </motion.button>
                
                <AnimatePresence>
                  {isColumnMenuOpen && (
                    <motion.div
                      className="absolute left-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20"
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                    >
                      <div className="py-1">
                        {columns.map((column) => (
                          <div 
                            key={column.accessor} 
                            className="px-4 py-2 flex items-center space-x-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => toggleColumnVisibility(column.accessor)}
                          >
                            <input
                              type="checkbox"
                              checked={visibleColumns.includes(column.accessor)}
                              onChange={() => {}}
                              className="rounded text-zinduka-navy focus:ring-blue-500"
                            />
                            <span>{column.header}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
          
          {/* Selected Rows Count */}
          {selectable && selectedRows.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-sm text-gray-700"
            >
              {selectedRows.length} {selectedRows.length === 1 ? 'row' : 'rows'} selected
            </motion.div>
          )}
        </div>
      )}
      
      {/* Table */}
      <div className="overflow-x-auto">
        <table className={getTableClasses()} ref={tableRef} {...props}>
          <thead className={getHeaderClasses()}>
            <tr>
              {/* Select All Checkbox */}
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === filteredData.length && filteredData.length > 0}
                    onChange={handleSelectAll}
                    className="rounded text-zinduka-navy focus:ring-blue-500"
                  />
                </th>
              )}
              
              {/* Column Headers */}
              {columns
                .filter(column => visibleColumns.includes(column.accessor))
                .map((column) => (
                  <th 
                    key={column.accessor}
                    className={getCellClasses(column)}
                    style={{ width: column.width || 'auto' }}
                  >
                    <div 
                      className={`flex items-center ${column.sortable ? 'cursor-pointer hover:text-zinduka-navy' : ''}`}
                      onClick={() => handleSort(column)}
                    >
                      <span>{column.header}</span>
                      {column.sortable && (
                        <span className="ml-1">
                          {getSortIcon(column)}
                        </span>
                      )}
                    </div>
                  </th>
                ))
              }
              
              {/* Actions Column */}
              {actions.length > 0 && (
                <th className="w-10 px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          
          <tbody className={`bg-white ${bodyClassName}`}>
            {isLoading ? (
              // Loading State
              <tr>
                <td 
                  colSpan={columns.filter(col => visibleColumns.includes(col.accessor)).length + (selectable ? 1 : 0) + (actions.length > 0 ? 1 : 0)}
                  className="px-4 py-8 text-center"
                >
                  <div className="flex flex-col items-center justify-center">
                    <ArrowPathIcon className="w-8 h-8 text-gray-400 animate-spin mb-2" />
                    <span className="text-gray-500">Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              // Empty State
              <tr>
                <td 
                  colSpan={columns.filter(col => visibleColumns.includes(col.accessor)).length + (selectable ? 1 : 0) + (actions.length > 0 ? 1 : 0)}
                  className="px-4 py-8 text-center"
                >
                  <div className="flex flex-col items-center justify-center">
                    <MagnifyingGlassIcon className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-gray-500">{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              // Data Rows
              filteredData.map((row, rowIndex) => (
                <motion.tr
                  key={row.id || rowIndex}
                  className={getRowClasses(rowIndex, selectedRows.includes(row.id))}
                  onClick={() => onRowClick?.(row)}
                  onMouseEnter={() => setActiveRowIndex(rowIndex)}
                  onMouseLeave={() => setActiveRowIndex(null)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: rowIndex * 0.03 }}
                  whileHover={highlightOnHover ? { scale: 1.01 } : {}}
                  layout
                >
                  {/* Row Select Checkbox */}
                  {selectable && (
                    <td className="w-10 px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedRows.includes(row.id)}
                        onChange={() => handleSelectRow(row.id)}
                        className="rounded text-zinduka-navy focus:ring-blue-500"
                      />
                    </td>
                  )}
                  
                  {/* Row Cells */}
                  {columns
                    .filter(column => visibleColumns.includes(column.accessor))
                    .map((column) => (
                      <td 
                        key={column.accessor} 
                        className={getCellClasses(column)}
                      >
                        {column.cell ? column.cell(row) : row[column.accessor]}
                      </td>
                    ))
                  }
                  
                  {/* Row Actions */}
                  {actions.length > 0 && (
                    <td className="w-10 px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="relative" ref={actionsMenuRef}>
                        <motion.button
                          type="button"
                          className="text-gray-400 hover:text-gray-600 focus:outline-none"
                          onClick={() => setIsActionsMenuOpen(isActionsMenuOpen === rowIndex ? null : rowIndex)}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <EllipsisHorizontalIcon className="w-5 h-5" />
                        </motion.button>
                        
                        <AnimatePresence>
                          {isActionsMenuOpen === rowIndex && (
                            <motion.div
                              className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20"
                              initial={{ opacity: 0, y: -10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -10, scale: 0.95 }}
                              transition={{ duration: 0.2, ease: 'easeOut' }}
                            >
                              <div className="py-1">
                                {actions.map((action, actionIndex) => (
                                  <div 
                                    key={actionIndex} 
                                    className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 cursor-pointer flex items-center"
                                    onClick={() => {
                                      action.onClick(row);
                                      setIsActionsMenuOpen(null);
                                    }}
                                  >
                                    {action.icon && (
                                      <span className="mr-2">{action.icon}</span>
                                    )}
                                    {action.label}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </td>
                  )}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      {pagination && (
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          {pagination}
        </div>
      )}
    </div>
  );
});

// Enhanced Pagination Component
export const EnhancedPagination = memo(({ 
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  pageSize = 10,
  totalItems = 0,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className = ''
}) => {
  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    
    if (totalPages <= maxPagesToShow) {
      // Show all pages if there are few
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);
      
      // Calculate middle pages
      let startPage = Math.max(2, currentPage - 1);
      let endPage = Math.min(totalPages - 1, currentPage + 1);
      
      // Adjust if at the start or end
      if (currentPage <= 2) {
        endPage = 4;
      } else if (currentPage >= totalPages - 1) {
        startPage = totalPages - 3;
      }
      
      // Add ellipsis after first page if needed
      if (startPage > 2) {
        pages.push('...');
      }
      
      // Add middle pages
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      
      // Add ellipsis before last page if needed
      if (endPage < totalPages - 1) {
        pages.push('...');
      }
      
      // Always show last page
      pages.push(totalPages);
    }
    
    return pages;
  };

  const pageNumbers = getPageNumbers();
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between w-full ${className}`}>
      {/* Page Size Selector */}
      <div className="flex items-center text-sm text-gray-700 mb-4 sm:mb-0">
        <span>Show</span>
        <select
          className="mx-2 rounded-md border-gray-300 py-1 text-sm focus:border-zinduka-navy focus:ring-blue-500"
          value={pageSize}
          onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
        >
          {pageSizeOptions.map(size => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>items</span>
      </div>
      
      {/* Items Range Display */}
      <div className="text-sm text-gray-700 mb-4 sm:mb-0">
        Showing <span className="font-medium">{totalItems > 0 ? startItem : 0}</span> to <span className="font-medium">{endItem}</span> of{' '}
        <span className="font-medium">{totalItems}</span> results
      </div>
      
      {/* Page Navigation */}
      <div className="flex items-center space-x-1">
        {/* Previous Page */}
        <motion.button
          type="button"
          className={`
            relative inline-flex items-center px-2 py-2 rounded-md text-sm font-medium
            ${currentPage === 1
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-700 hover:bg-gray-50 hover:text-zinduka-navy'
            }
          `}
          disabled={currentPage === 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          whileHover={currentPage !== 1 ? { scale: 1.1 } : {}}
          whileTap={currentPage !== 1 ? { scale: 0.95 } : {}}
        >
          <span className="sr-only">Previous</span>
          <ChevronUpIcon className="h-5 w-5 rotate-90" />
        </motion.button>
        
        {/* Page Numbers */}
        {pageNumbers.map((page, index) => (
          <React.Fragment key={index}>
            {page === '...' ? (
              <span className="px-3 py-2 text-gray-500">...</span>
            ) : (
              <motion.button
                type="button"
                className={`
                  relative inline-flex items-center px-3 py-2 rounded-md text-sm font-medium
                  ${currentPage === page
                    ? 'bg-zinduka-navy text-white'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-zinduka-navy'
                  }
                `}
                onClick={() => onPageChange?.(page)}
                whileHover={currentPage !== page ? { scale: 1.1 } : {}}
                whileTap={currentPage !== page ? { scale: 0.95 } : {}}
              >
                {page}
              </motion.button>
            )}
          </React.Fragment>
        ))}
        
        {/* Next Page */}
        <motion.button
          type="button"
          className={`
            relative inline-flex items-center px-2 py-2 rounded-md text-sm font-medium
            ${currentPage === totalPages
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-700 hover:bg-gray-50 hover:text-zinduka-navy'
            }
          `}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          whileHover={currentPage !== totalPages ? { scale: 1.1 } : {}}
          whileTap={currentPage !== totalPages ? { scale: 0.95 } : {}}
        >
          <span className="sr-only">Next</span>
          <ChevronDownIcon className="h-5 w-5 rotate-90" />
        </motion.button>
      </div>
    </div>
  );
});

EnhancedTable.displayName = 'EnhancedTable';
EnhancedPagination.displayName = 'EnhancedPagination';

export default {
  EnhancedTable,
  EnhancedPagination
};