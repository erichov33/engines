import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CurrencyDollarIcon,
  DevicePhoneMobileIcon,
  ChartBarIcon,
  BanknotesIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  UserIcon,
  BriefcaseIcon,
  HomeIcon,
  ClockIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const ProductRecommendationWizard = ({ onProductSelect, onSkip }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [answers, setAnswers] = useState({
    loanPurpose: '',
    loanAmount: '',
    repaymentPeriod: '',
    monthlyIncome: '',
    employmentType: '',
    urgency: ''
  });

  const loanProducts = [
    {
      id: 'cash-loan',
      icon: CurrencyDollarIcon,
      title: 'Cash Loan',
      description: 'Quick access to cash for your immediate needs',
      minAmount: 1000,
      maxAmount: 500000,
      interestRate: '12-24% p.a.',
      termMonths: '1-24 months',
      color: 'bg-blue-600',
      suitableFor: ['emergency', 'business', 'education', 'medical'],
      incomeRange: [15000, 1000000],
      urgencyLevel: ['immediate', 'within_week']
    },
    {
      id: 'airtime-advance',
      icon: DevicePhoneMobileIcon,
      title: 'Airtime Advance',
      description: 'Instant airtime credit when you need it most',
      minAmount: 10,
      maxAmount: 1000,
      interestRate: '5-10% per advance',
      termMonths: '7-30 days',
      color: 'bg-green-600',
      suitableFor: ['communication', 'emergency'],
      incomeRange: [5000, 100000],
      urgencyLevel: ['immediate']
    },
    {
      id: 'device-finance',
      icon: ChartBarIcon,
      title: 'Device Finance',
      description: 'Finance your smartphone, laptop, or tablet',
      minAmount: 5000,
      maxAmount: 200000,
      interestRate: '15-20% p.a.',
      termMonths: '6-36 months',
      color: 'bg-purple-600',
      suitableFor: ['technology', 'business', 'education'],
      incomeRange: [20000, 500000],
      urgencyLevel: ['within_week', 'within_month']
    },
    {
      id: 'bnpl',
      icon: BanknotesIcon,
      title: 'Buy Now Pay Later',
      description: 'Shop now and pay in convenient installments',
      minAmount: 500,
      maxAmount: 100000,
      interestRate: '0-15% p.a.',
      termMonths: '3-12 months',
      color: 'bg-orange-600',
      suitableFor: ['shopping', 'lifestyle', 'home'],
      incomeRange: [10000, 300000],
      urgencyLevel: ['immediate', 'within_week']
    }
  ];

  const questions = [
    {
      id: 1,
      title: 'What do you need the loan for?',
      subtitle: 'This helps us recommend the most suitable product',
      field: 'loanPurpose',
      type: 'radio',
      options: [
        { value: 'emergency', label: 'Emergency expenses', icon: ExclamationTriangleIcon },
        { value: 'business', label: 'Business investment', icon: BriefcaseIcon },
        { value: 'education', label: 'Education/Training', icon: UserIcon },
        { value: 'technology', label: 'Technology/Devices', icon: ChartBarIcon },
        { value: 'shopping', label: 'Shopping/Lifestyle', icon: BanknotesIcon },
        { value: 'home', label: 'Home improvement', icon: HomeIcon },
        { value: 'medical', label: 'Medical expenses', icon: UserIcon },
        { value: 'communication', label: 'Airtime/Communication', icon: DevicePhoneMobileIcon }
      ]
    },
    {
      id: 2,
      title: 'How much do you need?',
      subtitle: 'Enter the amount you would like to borrow',
      field: 'loanAmount',
      type: 'amount',
      placeholder: 'Enter amount in USD'
    },
    {
      id: 3,
      title: 'How quickly do you need the funds?',
      subtitle: 'This affects which products are available to you',
      field: 'urgency',
      type: 'radio',
      options: [
        { value: 'immediate', label: 'Immediately (within hours)', icon: ClockIcon },
        { value: 'within_week', label: 'Within a week', icon: ClockIcon },
        { value: 'within_month', label: 'Within a month', icon: ClockIcon }
      ]
    },
    {
      id: 4,
      title: 'What is your monthly income?',
      subtitle: 'This helps us determine your eligibility',
      field: 'monthlyIncome',
      type: 'amount',
      placeholder: 'Enter monthly income in USD'
    },
    {
      id: 5,
      title: 'What is your employment status?',
      subtitle: 'Different products have different employment requirements',
      field: 'employmentType',
      type: 'radio',
      options: [
        { value: 'employed', label: 'Employed (Permanent)', icon: BriefcaseIcon },
        { value: 'contract', label: 'Contract/Temporary', icon: BriefcaseIcon },
        { value: 'self_employed', label: 'Self-employed', icon: BriefcaseIcon },
        { value: 'business', label: 'Business owner', icon: BriefcaseIcon }
      ]
    }
  ];

  const handleAnswerChange = (field, value) => {
    setAnswers(prev => ({ ...prev, [field]: value }));
  };

  const getRecommendations = () => {
    const { loanPurpose, loanAmount, urgency, monthlyIncome } = answers;
    const amount = parseInt(loanAmount) || 0;
    const income = parseInt(monthlyIncome) || 0;

    return loanProducts
      .map(product => {
        let score = 0;
        let reasons = [];

        // Purpose match
        if (product.suitableFor.includes(loanPurpose)) {
          score += 30;
          reasons.push('Perfect match for your purpose');
        }

        // Amount range
        if (amount >= product.minAmount && amount <= product.maxAmount) {
          score += 25;
          reasons.push('Amount fits within product range');
        } else if (amount < product.minAmount) {
          score -= 10;
          reasons.push(`Minimum amount is $${product.minAmount.toLocaleString()}`);
        } else if (amount > product.maxAmount) {
          score -= 20;
          reasons.push(`Maximum amount is $${product.maxAmount.toLocaleString()}`);
        }

        // Urgency match
        if (product.urgencyLevel.includes(urgency)) {
          score += 20;
          reasons.push('Matches your timeline needs');
        }

        // Income range
        if (income >= product.incomeRange[0] && income <= product.incomeRange[1]) {
          score += 15;
          reasons.push('Income meets requirements');
        } else if (income < product.incomeRange[0]) {
          score -= 15;
          reasons.push(`Minimum income requirement: $${product.incomeRange[0].toLocaleString()}`);
        }

        // Bonus for exact matches
        if (loanPurpose === 'communication' && product.id === 'airtime-advance') {
          score += 20;
        }
        if (loanPurpose === 'technology' && product.id === 'device-finance') {
          score += 20;
        }
        if (loanPurpose === 'shopping' && product.id === 'bnpl') {
          score += 20;
        }

        return {
          ...product,
          score: Math.max(0, Math.min(100, score)),
          reasons,
          eligible: score > 30
        };
      })
      .sort((a, b) => b.score - a.score);
  };

  const nextStep = () => {
    if (currentStep < questions.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // Show recommendations
      setCurrentStep(questions.length + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentQuestion = questions.find(q => q.id === currentStep);
  const isLastQuestion = currentStep === questions.length;
  const showRecommendations = currentStep > questions.length;
  const canProceed = currentQuestion ? answers[currentQuestion.field] : false;

  if (showRecommendations) {
    const recommendations = getRecommendations();

    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Your Personalized Recommendations
          </h2>
          <p className="text-gray-600">
            Based on your answers, here are the best loan products for you
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {recommendations.slice(0, 3).map((product, index) => {
            const IconComponent = product.icon;
            const isRecommended = index === 0;
            
            return (
              <div
                key={product.id}
                className={`relative bg-white rounded-xl shadow-lg border-2 transition-all duration-200 hover:shadow-xl ${
                  isRecommended ? 'border-green-500 ring-2 ring-green-200' : 'border-gray-200'
                }`}
              >
                {isRecommended && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-green-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                      Best Match
                    </span>
                  </div>
                )}
                
                <div className={`${product.color} p-6 text-white rounded-t-xl`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold">{product.score}%</div>
                      <div className="text-sm opacity-90">Match</div>
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{product.title}</h3>
                  <p className="text-white/90 text-sm">{product.description}</p>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="text-sm text-gray-600">Amount Range</div>
                      <div className="font-semibold text-gray-900">
                        ${product.minAmount.toLocaleString()} - ${product.maxAmount.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">Interest Rate</div>
                      <div className="font-semibold text-green-600">{product.interestRate}</div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <div className="text-sm text-gray-600 mb-2">Why this matches:</div>
                    <ul className="space-y-1">
                      {product.reasons.slice(0, 2).map((reason, idx) => (
                        <li key={idx} className="flex items-center text-sm text-gray-700">
                          <CheckCircleIcon className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => onProductSelect(product.id)}
                      className={`flex-1 inline-flex items-center justify-center px-4 py-2 ${product.color} text-white rounded-lg hover:opacity-90 transition-opacity text-sm font-medium`}
                    >
                      Select This Product
                      <ArrowRightIcon className="w-4 h-4 ml-2" />
                    </button>
                    {index === 0 && (
                      <button
                        onClick={() => navigate('/products')}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                      >
                        View Details
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-8 text-center">
          <button
            onClick={onSkip}
            className="text-gray-600 hover:text-gray-800 text-sm font-medium"
          >
            Skip recommendations and choose manually
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">
            Question {currentStep} of {questions.length}
          </span>
          <span className="text-sm text-gray-500">
            {Math.round((currentStep / questions.length) * 100)}% Complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-zinduka-gold h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / questions.length) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Question */}
      {currentQuestion && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {currentQuestion.title}
            </h2>
            <p className="text-gray-600">{currentQuestion.subtitle}</p>
          </div>

          {currentQuestion.type === 'radio' && (
            <div className="space-y-3">
              {currentQuestion.options.map((option) => {
                const IconComponent = option.icon;
                return (
                  <label
                    key={option.value}
                    className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-50 ${
                      answers[currentQuestion.field] === option.value
                        ? 'border-zinduka-gold bg-zinduka-gold/5'
                        : 'border-gray-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name={currentQuestion.field}
                      value={option.value}
                      checked={answers[currentQuestion.field] === option.value}
                      onChange={(e) => handleAnswerChange(currentQuestion.field, e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex items-center flex-1">
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-4">
                        <IconComponent className="w-5 h-5 text-gray-600" />
                      </div>
                      <span className="text-gray-900 font-medium">{option.label}</span>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      answers[currentQuestion.field] === option.value
                        ? 'border-zinduka-gold bg-zinduka-gold'
                        : 'border-gray-300'
                    }`}>
                      {answers[currentQuestion.field] === option.value && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'amount' && (
            <div className="max-w-md mx-auto">
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                  $
                </span>
                <input
                  type="number"
                  placeholder={currentQuestion.placeholder}
                  value={answers[currentQuestion.field]}
                  onChange={(e) => handleAnswerChange(currentQuestion.field, e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:border-zinduka-gold focus:outline-none text-lg"
                />
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className="flex items-center px-6 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeftIcon className="w-4 h-4 mr-2" />
              Previous
            </button>
            
            <button
              onClick={nextStep}
              disabled={!canProceed}
              className="flex items-center px-6 py-2 bg-zinduka-gold text-zinduka-navy rounded-lg hover:bg-zinduka-gold-light disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {isLastQuestion ? 'Get Recommendations' : 'Next'}
              <ArrowRightIcon className="w-4 h-4 ml-2" />
            </button>
          </div>
        </div>
      )}
      
      <div className="mt-6 text-center">
        <button
          onClick={onSkip}
          className="text-gray-600 hover:text-gray-800 text-sm font-medium"
        >
          Skip wizard and choose product manually
        </button>
      </div>
    </div>
  );
};

export default ProductRecommendationWizard;