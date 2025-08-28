import React, { useState, memo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { SkipLink } from './AccessibilityEnhancements';
import { preloadRoute } from '../utils/routePreloader';
import { 
  Bars3Icon, 
  XMarkIcon, 
  UserIcon, 
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import ZindukaLogo from '../assets/zinduka-logo.svg';

const Navbar = memo(() => {
  const { isAuthenticated, user, logout } = useAuth();
  const { showSuccess, showError } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const isStaffArea = location.pathname.startsWith('/staff');

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      showSuccess('Logged out successfully');
      navigate('/');
    } catch (error) {
      showError('Logout failed. Please try again.');
    }
    setIsUserMenuOpen(false);
  }, [logout, showSuccess, showError, navigate]);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  }, [isMobileMenuOpen]);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const publicNavItems = [
    { 
      name: 'Home', 
      href: '/', 
      current: location.pathname === '/',
      preloader: () => import('../pages/public/HomePage')
    },
    { 
      name: 'Products', 
      href: '/products', 
      current: location.pathname === '/products',
      preloader: () => import('../pages/public/ProductsPage')
    },
    { 
      name: 'Apply for Loan', 
      href: '/apply', 
      current: location.pathname === '/apply',
      preloader: () => import('../pages/public/ApplyPage')
    },
    { 
      name: 'Check Status', 
      href: '/status', 
      current: location.pathname === '/status',
      preloader: () => import('../pages/public/ApplicationStatus')
    }
  ];

  // Route preloading handler
  const handleRoutePreload = useCallback((preloader) => {
    if (preloader) {
      preloadRoute(preloader);
    }
  }, []);

  const staffNavItems = [
    { name: 'Dashboard', href: '/staff/dashboard', current: location.pathname === '/staff/dashboard' },
    { 
      name: 'Applications', 
      href: '/staff/applications', 
      current: location.pathname.startsWith('/staff/applications'),
      dropdown: [
        { name: 'Applications Queue', href: '/staff/applications', current: location.pathname === '/staff/applications' },
        { name: 'Real-time View', href: '/staff/applications-realtime', current: location.pathname === '/staff/applications-realtime' }
      ]
    },
    { 
      name: 'Verifications', 
      href: '/staff/verifications', 
      current: location.pathname.startsWith('/staff/verifications'),
      dropdown: [
        { name: 'Verification Dashboard', href: '/staff/verifications/dashboard', current: location.pathname === '/staff/verifications/dashboard' },
        { name: 'Verification Status', href: '/staff/verifications/status', current: location.pathname === '/staff/verifications/status' }
      ]
    },
    { name: 'Workflows', href: '/staff/workflows', current: location.pathname === '/staff/workflows' },
    { name: 'Products', href: '/staff/products', current: location.pathname === '/staff/products', adminOnly: true },
    { name: 'Users', href: '/staff/users', current: location.pathname === '/staff/users', adminOnly: true },
    { name: 'Audit Logs', href: '/staff/audit', current: location.pathname === '/staff/audit' }
  ];

  const navItems = isStaffArea ? staffNavItems : publicNavItems;
  const filteredNavItems = navItems.filter(item => 
    !item.adminOnly || (user && user.role === 'admin')
  );

  return (
    <>
      <SkipLink />
      <nav className="bg-white/95 backdrop-blur-md shadow-soft border-b border-gray-100 sticky top-0 z-50" role="navigation" aria-label="Main navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-18">
          {/* Logo and brand */}
          <div className="flex items-center">
            <Link to={isStaffArea ? '/staff/dashboard' : '/'} className="flex items-center group transition-all duration-200" aria-label="Zinduka home">
              <div className="flex-shrink-0">
                <img src={ZindukaLogo} alt="Zinduka logo" className="h-9 w-auto transition-transform duration-200 group-hover:scale-105" />
              </div>
              <div className="ml-4">
                <div className="text-xl font-bold text-zinduka-navy tracking-tight">
                  Zinduka
                  {isStaffArea && (
                    <span className="ml-3 text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">Staff Portal</span>
                  )}
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop navigation */}
          <div className="hidden md:flex md:items-center md:space-x-8" role="menubar">
            {filteredNavItems.map((item) => (
              item.dropdown ? (
                <div key={item.name} className="relative group">
                  <button
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center ${
                      item.current
                        ? 'bg-zinduka-gold/15 text-zinduka-navy border border-zinduka-gold/30 shadow-soft'
                        : 'text-gray-600 hover:text-zinduka-navy hover:bg-gray-100/80 hover:shadow-soft'
                    }`}
                    aria-expanded="false"
                    aria-haspopup="menu"
                    role="menuitem"
                  >
                    {item.name}
                    <ChevronDownIcon className="ml-1 w-4 h-4" aria-hidden="true" />
                  </button>
                  <div className="absolute left-0 mt-3 w-52 bg-white/95 backdrop-blur-md rounded-xl shadow-medium border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50" role="menu">
                    <div className="py-2">
                      {item.dropdown.map((dropdownItem) => (
                        <Link
                          key={dropdownItem.name}
                          to={dropdownItem.href}
                          className={`block px-4 py-3 text-sm font-medium transition-all duration-200 rounded-lg mx-2 ${
                            dropdownItem.current
                              ? 'bg-zinduka-gold/15 text-zinduka-navy shadow-soft'
                              : 'text-gray-700 hover:bg-gray-100/80 hover:text-zinduka-navy'
                          }`}
                          role="menuitem"
                        >
                          {dropdownItem.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.name}
                  to={item.href}
                  onMouseEnter={() => handleRoutePreload(item.preloader)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    item.current
                      ? 'bg-zinduka-gold/15 text-zinduka-navy border border-zinduka-gold/30 shadow-soft'
                      : 'text-gray-600 hover:text-zinduka-navy hover:bg-gray-100/80 hover:shadow-soft'
                  }`}
                >
                  {item.name}
                </Link>
              )
            ))}
            
            {/* Staff Portal CTA - only show on public pages */}
            {!isStaffArea && (
              <Link
                to="/staff/dashboard"
                className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-zinduka-navy to-zinduka-navy-light text-white font-semibold rounded-xl hover:from-zinduka-navy-dark hover:to-zinduka-navy transition-all duration-300 shadow-soft hover:shadow-medium transform hover:scale-105"
              >
                <UserGroupIcon className="mr-2 w-4 h-4" />
                Staff Portal
              </Link>
            )}
          </div>

          {/* User menu */}
          <div className="hidden md:flex md:items-center">
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinduka-gold"
                >
                  <div className="flex items-center space-x-2 px-3 py-2 rounded-md hover:bg-gray-50">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <UserIcon className="w-5 h-5 text-gray-600" />
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-gray-900">
                        {user?.name || 'User'}
                      </div>
                      <div className="text-xs text-gray-500 capitalize">
                        {user?.role || 'Staff'}
                      </div>
                    </div>
                    <ChevronDownIcon className="w-4 h-4 text-gray-400" />
                  </div>
                </button>

                {/* User dropdown menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-200">
                    <div className="px-4 py-2 text-xs text-gray-500 border-b border-gray-100">
                      Signed in as <span className="font-medium">{user?.email}</span>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <ArrowRightOnRectangleIcon className="w-4 h-4 mr-2" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={toggleMobileMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-zinduka-gold"
            >
              {isMobileMenuOpen ? (
                <XMarkIcon className="block h-6 w-6" />
              ) : (
                <Bars3Icon className="block h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-gray-50 border-t border-gray-200">
            {filteredNavItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={closeMobileMenu}
                className={`block px-3 py-2 rounded-md text-base font-medium ${
                  item.current
                    ? 'bg-zinduka-gold bg-opacity-20 text-zinduka-navy'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {item.name}
              </Link>
            ))}
            
            {/* Staff Portal CTA - only show on public pages */}
            {!isStaffArea && (
              <Link
                to="/staff/dashboard"
                onClick={closeMobileMenu}
                className="flex items-center px-3 py-2 mt-2 bg-zinduka-navy text-white font-medium rounded-md hover:bg-zinduka-navy-dark transition-colors duration-200"
              >
                <UserGroupIcon className="mr-2 w-5 h-5" />
                Staff Portal
              </Link>
            )}
            
            {/* Mobile user menu */}
            {isAuthenticated && (
              <div className="border-t border-gray-200 pt-4 mt-4">
                <div className="flex items-center px-3 py-2">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <UserIcon className="w-5 h-5 text-gray-600" />
                  </div>
                  <div className="ml-3">
                    <div className="text-base font-medium text-gray-900">
                      {user?.name || 'User'}
                    </div>
                    <div className="text-sm text-gray-500">
                      {user?.email}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <ArrowRightOnRectangleIcon className="w-5 h-5 mr-2" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close user menu */}
      {isUserMenuOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsUserMenuOpen(false)}
        />
      )}
    </nav>
    </>
  );
});

export default Navbar;