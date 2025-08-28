import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProductRecommendationWizard from '../../components/ProductRecommendationWizard';
import ApplicationForm from './ApplicationForm';
import {
  SparklesIcon,
  DocumentTextIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';

const ApplyPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [currentView, setCurrentView] = useState('selection'); // 'selection', 'wizard', 'form'
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    // Check if a product was pre-selected from URL params
    const productParam = searchParams.get('product');
    if (productParam) {
      setSelectedProduct(productParam);
      setCurrentView('form');
    }
  }, [searchParams]);

  const handleProductSelect = (productId) => {
    setSelectedProduct(productId);
    setCurrentView('form');
  };

  const handleSkipWizard = () => {
    setCurrentView('form');
  };

  const handleStartWizard = () => {
    setCurrentView('wizard');
  };

  const handleManualSelection = () => {
    setCurrentView('form');
  };

  const handleBackToSelection = () => {
    setCurrentView('selection');
    setSelectedProduct(null);
  };

  if (currentView === 'wizard') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <button
              onClick={handleBackToSelection}
              className="inline-flex items-center text-gray-600 hover:text-gray-800 mb-4"
            >
              ← Back to options
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Find Your Perfect Loan
            </h1>
            <p className="text-gray-600">
              Answer a few quick questions to get personalized product recommendations
            </p>
          </div>

          <ProductRecommendationWizard
            onProductSelect={handleProductSelect}
            onSkip={handleSkipWizard}
          />
        </div>
      </div>
    );
  }

  if (currentView === 'form') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* Header with back button */}
          <div className="text-center mb-6">
            <button
              onClick={handleBackToSelection}
              className="inline-flex items-center text-gray-600 hover:text-gray-800 mb-4"
            >
              ← Back to options
            </button>
            {selectedProduct && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 max-w-md mx-auto">
                <p className="text-green-800 text-sm">
                  <SparklesIcon className="w-4 h-4 inline mr-1" />
                  Recommended product: <strong>{selectedProduct.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
                </p>
              </div>
            )}
          </div>

          <ApplicationForm selectedProduct={selectedProduct} />
        </div>
      </div>
    );
  }

  // Selection view
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Apply for a Loan
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose how you'd like to start your loan application
          </p>
        </div>

        {/* Options */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Recommendation Wizard Option */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-200">
            <div className="bg-gradient-to-br from-zinduka-gold to-zinduka-gold-light p-8 text-zinduka-navy">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mb-6">
                <SparklesIcon className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold mb-3">
                Get Personalized Recommendations
              </h3>
              <p className="text-zinduka-navy/80">
                Answer a few quick questions and we'll recommend the best loan products for your needs
              </p>
            </div>
            
            <div className="p-8">
              <div className="space-y-4 mb-8">
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm">Takes only 2-3 minutes</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm">Personalized product matching</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm">See why products match your needs</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm">Compare multiple options</span>
                </div>
              </div>
              
              <button
                onClick={handleStartWizard}
                className="w-full bg-zinduka-gold text-zinduka-navy py-3 px-6 rounded-lg font-semibold hover:bg-zinduka-gold-light transition-colors flex items-center justify-center"
              >
                Start Recommendation Wizard
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </button>
            </div>
          </div>

          {/* Manual Selection Option */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-200">
            <div className="bg-gradient-to-br from-zinduka-navy to-blue-800 p-8 text-white">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mb-6">
                <DocumentTextIcon className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold mb-3">
                Choose Product Manually
              </h3>
              <p className="text-white/80">
                Already know which loan product you want? Jump straight to the application form
              </p>
            </div>
            
            <div className="p-8">
              <div className="space-y-4 mb-8">
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm">Skip directly to application</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm">Choose from all available products</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm">Faster if you know what you want</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm">Full control over selection</span>
                </div>
              </div>
              
              <button
                onClick={handleManualSelection}
                className="w-full bg-zinduka-navy text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-800 transition-colors flex items-center justify-center"
              >
                Start Application Form
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </button>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            Need help deciding? Check out our
          </p>
          <button
            onClick={() => navigate('/products')}
            className="text-zinduka-gold hover:text-zinduka-gold-light font-medium"
          >
            Product Comparison Guide →
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApplyPage;