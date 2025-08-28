import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import { productsAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  BanknotesIcon,
  ClockIcon,
  CheckCircleIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  FunnelIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';

const ProductsPage = () => {
  const { showError } = useNotification();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProducts = useCallback(async () => {
    try {
      const response = await productsAPI.getAll();
      setProducts(response.data.products);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      showError(handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  const filterProducts = useCallback(() => {
    let filtered = products;

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(product => product.type === selectedType);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProducts(filtered);
  }, [products, selectedType, searchTerm]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    filterProducts();
  }, [filterProducts]);

  const getProductIcon = (type) => {
    switch (type) {
      case 'airtime':
        return <DevicePhoneMobileIcon className="w-8 h-8" />;
      case 'cash':
        return <BanknotesIcon className="w-8 h-8" />;
      case 'device':
        return <ComputerDesktopIcon className="w-8 h-8" />;
      case 'bnpl':
        return <CreditCardIcon className="w-8 h-8" />;
      default:
        return <BanknotesIcon className="w-8 h-8" />;
    }
  };

  const getProductColor = (type) => {
    switch (type) {
      case 'airtime':
        return 'text-zinduka-navy bg-zinduka-gold bg-opacity-20 border-zinduka-gold';
      case 'cash':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'device':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'bnpl':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (rate) => {
    return `${rate}%`;
  };

  const productTypes = [
    { value: 'all', label: 'All Products' },
    { value: 'airtime', label: 'Airtime Advance' },
    { value: 'cash', label: 'Cash Loans' },
    { value: 'device', label: 'Device Finance' },
    { value: 'bnpl', label: 'Buy Now Pay Later' }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading products..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Our Loan Products
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Choose from our range of flexible loan products designed to meet your financial needs.
            Quick approval, competitive rates, and transparent terms.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Products
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
                placeholder="Search by name or description..."
              />
            </div>
            
            {/* Type Filter */}
            <div className="sm:w-64">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Type
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:border-transparent"
              >
                {productTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-600">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map(product => (
              <div key={product.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                {/* Product Header */}
                <div className={`p-4 border-b border-gray-200 ${getProductColor(product.type)}`}>
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {getProductIcon(product.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold truncate">
                        {product.name}
                      </h3>
                      <p className="text-sm opacity-90 capitalize">
                        {product.type.replace('_', ' ')} Loan
                      </p>
                    </div>
                  </div>
                </div>

                {/* Product Details */}
                <div className="p-4">
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {product.description}
                  </p>
                  
                  <div className="space-y-3">
                    {/* Amount Range */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Amount Range:</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(product.min_amount)} - {formatCurrency(product.max_amount)}
                      </span>
                    </div>
                    
                    {/* Interest Rate */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Interest Rate:</span>
                      <span className="font-medium text-gray-900">
                        {formatPercentage(product.interest_rate)}
                      </span>
                    </div>
                    
                    {/* Term */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Repayment Term:</span>
                      <span className="font-medium text-gray-900">
                        {product.term_months} months
                      </span>
                    </div>
                    
                    {/* Processing Time */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Processing:</span>
                      <span className="font-medium text-green-600 flex items-center">
                        <ClockIcon className="w-4 h-4 mr-1" />
                        24-48 hours
                      </span>
                    </div>
                  </div>
                  
                  {/* Features */}
                  {product.features && product.features.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Features:</h4>
                      <ul className="space-y-1">
                        {product.features.slice(0, 3).map((feature, index) => (
                          <li key={index} className="flex items-center text-sm text-gray-600">
                            <CheckCircleIcon className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Product Footer */}
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
                  <Link
                    to="/apply"
                    state={{ selectedProduct: product.type }}
                    className="w-full inline-flex items-center justify-center px-4 py-2 bg-zinduka-navy text-white text-sm font-medium rounded-md hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2 transition-colors"
                  >
                    Apply Now
                    <ArrowRightIcon className="w-4 h-4 ml-2" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* No Products Found */
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <FunnelIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Products Found
            </h3>
            <p className="text-gray-600 mb-4">
              No products match your current search criteria.
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedType('all');
              }}
              className="inline-flex items-center px-4 py-2 bg-zinduka-navy text-white text-sm font-medium rounded-md hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-zinduka-gold focus:ring-offset-2"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Product Comparison */}
        {filteredProducts.length > 1 && (
          <div className="mt-12 bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Product Comparison
            </h2>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount Range
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Interest Rate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Term
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredProducts.map(product => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${getProductColor(product.type)}`}>
                            {getProductIcon(product.type)}
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900">
                              {product.name}
                            </div>
                            <div className="text-sm text-gray-500 capitalize">
                              {product.type.replace('_', ' ')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(product.min_amount)} - {formatCurrency(product.max_amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPercentage(product.interest_rate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {product.term_months} months
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          to="/apply"
                          state={{ selectedProduct: product.type }}
                          className="text-zinduka-navy hover:text-zinduka-navy-dark"
                        >
                          Apply
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Call to Action */}
        <div className="mt-12 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Ready to Apply?
          </h2>
          <p className="text-white mb-6 max-w-2xl mx-auto">
            Get started with your loan application today. Our quick and easy process 
            ensures you get the funds you need when you need them.
          </p>
          <div className="space-y-4 sm:space-y-0 sm:space-x-4 sm:flex sm:justify-center">
            <Link
              to="/apply"
              className="inline-flex items-center px-6 py-3 bg-white text-zinduka-navy font-medium rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-zinduka-navy transition-colors"
            >
              Start Application
              <ArrowRightIcon className="w-5 h-5 ml-2" />
            </Link>
            <Link
              to="/status"
              className="inline-flex items-center px-6 py-3 border border-white text-white font-medium rounded-md hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-zinduka-navy transition-colors"
            >
              Check Status
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;