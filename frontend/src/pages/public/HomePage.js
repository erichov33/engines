import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CurrencyDollarIcon,
  ShieldCheckIcon,
  DevicePhoneMobileIcon,
  ChartBarIcon,
  CheckCircleIcon,
  UserGroupIcon,
  BanknotesIcon
} from '@heroicons/react/24/outline';

const HomePage = () => {
  const features = [
    {
      icon: ShieldCheckIcon,
      title: 'Risk Intelligence',
      description: 'Advanced AI-powered risk assessment for accurate decision making in complex African markets.'
    },
    {
      icon: ChartBarIcon,
      title: 'Real-time Analytics',
      description: 'Instant data processing and insights to accelerate financial inclusion across the continent.'
    },
    {
      icon: CheckCircleIcon,
      title: 'Market Expertise',
      description: 'Deep understanding of African financial landscapes with localized solutions.'
    },
    {
      icon: DevicePhoneMobileIcon,
      title: 'Integrated Platform',
      description: 'Comprehensive Fintech and Data Analytics platform built for African financial institutions.'
    }
  ];

  const loanProducts = [
    {
      id: 'cash',
      icon: BanknotesIcon,
      title: 'Cash Loan',
      description: 'Quick cash loans for personal and business needs with flexible repayment terms.',
      minAmount: 1000,
      maxAmount: 100000,
      interestRate: '12-18%',
      termMonths: '6-36 months',
      eligibility: ['18+ years old', 'Regular income', 'Valid ID'],
      features: ['Quick approval', 'Flexible terms', 'No collateral required'],
      color: 'bg-zinduka-navy'
    },
    {
      id: 'airtime',
      icon: DevicePhoneMobileIcon,
      title: 'Airtime Advance',
      description: 'Instant airtime credit when you need it most, repaid automatically.',
      minAmount: 50,
      maxAmount: 5000,
      interestRate: '5-10%',
      termMonths: '1-3 months',
      eligibility: ['Active mobile number', 'Usage history', 'Valid ID'],
      features: ['Instant approval', 'Auto-repayment', 'No paperwork'],
      color: 'bg-green-600'
    },
    {
      id: 'device',
      icon: DevicePhoneMobileIcon,
      title: 'Device Finance',
      description: 'Finance smartphones, laptops, and other devices with affordable monthly payments.',
      minAmount: 5000,
      maxAmount: 200000,
      interestRate: '15-20%',
      termMonths: '12-24 months',
      eligibility: ['Stable income', 'Good credit history', 'Valid ID'],
      features: ['Latest devices', 'Warranty included', 'Trade-in options'],
      color: 'bg-blue-600'
    },
    {
      id: 'bnpl',
      icon: CurrencyDollarIcon,
      title: 'Buy Now Pay Later',
      description: 'Shop now and pay in installments with our flexible BNPL solution.',
      minAmount: 500,
      maxAmount: 50000,
      interestRate: '0-15%',
      termMonths: '3-12 months',
      eligibility: ['18+ years old', 'Valid payment method', 'Good standing'],
      features: ['Zero interest options', 'Instant approval', 'Wide merchant network'],
      color: 'bg-purple-600'
    }
  ];

  const solutions = [
    {
      icon: ShieldCheckIcon,
      title: 'Risk Assessment',
      description: 'AI-powered risk evaluation tools for accurate lending decisions.',
      feature: 'Real-time scoring',
      benefit: 'Reduced defaults',
      color: 'bg-zinduka-navy'
    },
    {
      icon: ChartBarIcon,
      title: 'Data Analytics',
      description: 'Advanced analytics platform for market insights and trends.',
      feature: 'Predictive modeling',
      benefit: 'Better decisions',
      color: 'bg-zinduka-gold'
    },
    {
      icon: DevicePhoneMobileIcon,
      title: 'Mobile Integration',
      description: 'Seamless mobile-first solutions for African markets.',
      feature: 'Cross-platform',
      benefit: 'Wider reach',
      color: 'bg-zinduka-navy'
    },
    {
      icon: CurrencyDollarIcon,
      title: 'Payment Solutions',
      description: 'Integrated payment processing and financial services.',
      feature: 'Multi-channel',
      benefit: 'Enhanced UX',
      color: 'bg-zinduka-gold'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Platform Integration',
      description: 'Seamlessly integrate our fintech platform with your existing systems.'
    },
    {
      step: '02',
      title: 'Data Analytics Setup',
      description: 'Configure advanced analytics and risk assessment tools for your market.'
    },
    {
      step: '03',
      title: 'AI Implementation',
      description: 'Deploy intelligent decision-making algorithms tailored to African markets.'
    },
    {
      step: '04',
      title: 'Scale & Optimize',
      description: 'Monitor performance and optimize for maximum financial inclusion impact.'
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
                <span className="block text-black">Powering Intelligent</span>
                <span className="block text-black">Decisions for Africa's</span>
                <span className="block text-black">Financial Future</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Overcome complex risk, accelerate financial inclusion, and gain unprecedented insights with 
                our integrated Fintech and Data Analytics platform, built for the unique demands of the African market.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/apply"
                  className="inline-flex items-center justify-center px-8 py-4 bg-zinduka-gold text-zinduka-navy font-semibold rounded-lg hover:bg-zinduka-gold-light transition-colors duration-200 shadow-lg"
                >
                  Get Started Today
                  <ArrowRightIcon className="ml-2 w-5 h-5" />
                </Link>
              </div>
            </div>
            
            <div className="hidden lg:block">
              <div className="relative">
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 border border-gray-200 shadow-lg">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Risk Assessment</span>
                      <span className="font-semibold text-zinduka-gold">Real-time</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Data Analytics</span>
                      <span className="font-semibold text-zinduka-gold">Advanced AI</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Market Coverage</span>
                      <span className="font-semibold text-zinduka-gold">Pan-African</span>
                    </div>
                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex items-center justify-between text-lg font-bold">
                        <span className="text-gray-900">Financial Inclusion</span>
                        <span className="text-zinduka-gold">Accelerated</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-zinduka-navy mb-4">
              Intelligent Intelligence & Agility
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Explore Our Intelligent Solutions
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {features.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <div key={index} className="bg-zinduka-navy rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <div className="w-12 h-12 bg-zinduka-gold rounded-lg flex items-center justify-center mb-6">
                    <IconComponent className="w-6 h-6 text-zinduka-navy" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-4">
                    {feature.title}
                  </h3>
                  <p className="text-gray-300 leading-relaxed text-sm">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Loan Products Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-zinduka-navy mb-4">
              Our Loan Products
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Choose from our range of flexible loan products designed to meet your financial needs.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/products"
                className="inline-flex items-center px-6 py-3 bg-zinduka-navy text-white rounded-lg hover:bg-zinduka-navy-dark transition-colors"
              >
                View All Products
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </Link>
              <Link
                to="/apply"
                className="inline-flex items-center px-6 py-3 bg-zinduka-gold text-zinduka-navy rounded-lg hover:bg-zinduka-gold-light transition-colors"
              >
                Help Me Choose
                <UserGroupIcon className="w-5 h-5 ml-2" />
              </Link>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {loanProducts.map((product, index) => {
              const IconComponent = product.icon;
              return (
                <div key={product.id} className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow duration-200 overflow-hidden">
                  {/* Product Header */}
                  <div className={`${product.color} p-6 text-white`}>
                    <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center mb-4">
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">
                      {product.title}
                    </h3>
                    <p className="text-white/90 text-sm">
                      {product.description}
                    </p>
                  </div>
                  
                  {/* Product Details */}
                  <div className="p-6">
                    {/* Amount Range */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-600">Amount Range</span>
                        <span className="text-sm font-bold text-zinduka-navy">
                          ${product.minAmount.toLocaleString()} - ${product.maxAmount.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-600">Interest Rate</span>
                        <span className="text-sm font-bold text-green-600">{product.interestRate}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Term</span>
                        <span className="text-sm font-bold text-gray-900">{product.termMonths}</span>
                      </div>
                    </div>
                    
                    {/* Features */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Key Features</h4>
                      <ul className="space-y-1">
                        {product.features.slice(0, 2).map((feature, idx) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <CheckCircleIcon className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    {/* Eligibility */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Basic Requirements</h4>
                      <ul className="space-y-1">
                        {product.eligibility.slice(0, 2).map((req, idx) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <div className="w-2 h-2 bg-zinduka-gold rounded-full mr-2 flex-shrink-0"></div>
                            {req}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    {/* Apply Button */}
                    <Link
                      to={`/apply?product=${product.id}`}
                      className={`w-full inline-flex items-center justify-center px-4 py-2 ${product.color} text-white rounded-lg hover:opacity-90 transition-opacity text-sm font-medium`}
                    >
                      Apply Now
                      <ArrowRightIcon className="w-4 h-4 ml-2" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solutions Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-zinduka-navy mb-4">
              Fintech Solutions
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive platform solutions designed for African financial institutions.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {solutions.map((product, index) => {
              const IconComponent = product.icon;
              const isGold = product.color === 'bg-zinduka-gold';
              return (
                <div key={index} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-lg transition-all duration-200 border border-gray-100">
                  <div className={`w-12 h-12 ${product.color} rounded-lg flex items-center justify-center mb-4`}>
                    <IconComponent className={`w-6 h-6 ${isGold ? 'text-zinduka-navy' : 'text-white'}`} />
                  </div>
                  <h3 className="text-lg font-semibold text-zinduka-navy mb-2">
                    {product.title}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                    {product.description}
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Feature:</span>
                      <span className="font-medium text-zinduka-navy">{product.feature}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Benefit:</span>
                      <span className="font-medium text-zinduka-gold">{product.benefit}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="text-center mt-12">
            <Link
              to="/products"
              className="inline-flex items-center px-6 py-3 bg-zinduka-gold text-zinduka-navy font-semibold rounded-lg hover:bg-zinduka-gold-light transition-colors duration-200"
            >
              Explore Our Solutions
              <ArrowRightIcon className="ml-2 w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-zinduka-navy mb-4">
              Driving Insights Results for African Lenders
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our proven implementation process ensures successful platform deployment and optimization.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="relative mb-6">
                  <div className="w-16 h-16 bg-zinduka-gold text-zinduka-navy rounded-full flex items-center justify-center text-xl font-bold mx-auto">
                    {step.step}
                  </div>
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-zinduka-gold -translate-y-0.5" />
                  )}
                </div>
                <h3 className="text-lg font-semibold text-zinduka-navy mb-3">
                  {step.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Link
              to="/apply"
              className="inline-flex items-center px-8 py-4 bg-zinduka-gold text-zinduka-navy font-semibold rounded-lg hover:bg-zinduka-gold-light transition-colors duration-200 shadow-lg"
            >
              Get Started Today
              <ArrowRightIcon className="ml-2 w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-zinduka-navy">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Transform Your Financial Services?
          </h2>
          <p className="text-xl text-gray-200 mb-8 max-w-2xl mx-auto">
            Join leading African financial institutions who trust Zinduka to power their intelligent decision-making.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/apply"
              className="inline-flex items-center justify-center px-8 py-4 bg-zinduka-gold text-zinduka-navy font-semibold rounded-lg hover:bg-zinduka-gold-light transition-colors duration-200 shadow-lg"
            >
              Get Started Today
              <ArrowRightIcon className="ml-2 w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;