import React from 'react';
import { Link } from 'react-router-dom';
import ZindukaLogo from '../assets/zinduka-logo.svg';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-r from-zinduka-navy/10 to-transparent"></div>
      <div className="relative max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Company Info */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center mb-6">
              <div className="flex-shrink-0">
                <img src={ZindukaLogo} alt="Zinduka" className="h-10 w-auto" />
              </div>
              <span className="ml-4 text-2xl font-bold tracking-tight">Zinduka</span>
            </div>
            <p className="text-gray-300 text-base max-w-md leading-relaxed mb-8">
              Empowering financial inclusion through innovative loan processing solutions. 
              Fast, secure, and transparent lending for everyone.
            </p>

          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-white tracking-wider uppercase mb-6 border-b border-white/20 pb-2">
              Quick Links
            </h3>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/apply" className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block">
                  Apply for Loan
                </Link>
              </li>
              <li>
                <Link to="/status" className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block">
                  Check Status
                </Link>
              </li>
              <li>
                <Link to="/products" className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block">
                  Our Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-bold text-white tracking-wider uppercase mb-6 border-b border-white/20 pb-2">
              Support
            </h3>
            <ul className="space-y-3">
              <li>
                <button className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block text-left">
                  Help Center
                </button>
              </li>
              <li>
                <button className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block text-left">
                  Contact Us
                </button>
              </li>
              <li>
                <button className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block text-left">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button className="text-gray-300 hover:text-white text-sm transition-all duration-200 hover:translate-x-1 block text-left">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-gray-400 text-sm font-medium">
              © {currentYear} Zinduka. All rights reserved.
            </div>
            
            <div className="mt-6 md:mt-0">
              <div className="flex items-center space-x-8">
                <div className="flex items-center space-x-2 bg-white/5 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10">
                  <span className="text-gray-300 text-xs font-medium">
                    Secure & Encrypted
                  </span>
                </div>
                <div className="flex items-center space-x-2 bg-green-500/10 backdrop-blur-sm rounded-lg px-3 py-2 border border-green-500/20">
                  <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                  <span className="text-green-300 text-xs font-medium">SSL Protected</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;