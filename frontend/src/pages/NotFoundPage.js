import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-9xl font-bold text-zinduka-navy">404</h1>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Page Not Found
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sorry, we couldn't find the page you're looking for.
          </p>
        </div>
        
        <div className="mt-8 space-y-4">
          <Link
            to="/"
            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-zinduka-navy hover:bg-zinduka-navy-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinduka-gold transition duration-150 ease-in-out"
          >
            Go back home
          </Link>
          
          <Link
            to="/apply"
            className="group relative w-full flex justify-center py-2 px-4 border border-zinduka-navy text-sm font-medium rounded-md text-zinduka-navy bg-white hover:bg-zinduka-gold/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinduka-gold transition duration-150 ease-in-out"
          >
            Apply for a loan
          </Link>
        </div>
        
        <div className="mt-8">
          <p className="text-xs text-gray-500">
            If you believe this is an error, please contact our support team.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;