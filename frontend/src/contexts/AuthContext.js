import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  // Demo mode - always authenticated with mock user
  const [user, setUser] = useState({
    id: 1,
    email: 'demo@example.com',
    name: 'Demo User',
    role: 'admin',
    created_at: new Date().toISOString()
  });
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true);

  // Demo mode - set up demo token
  useEffect(() => {
    // Set demo token for API requests
    const demoToken = 'demo-jwt-token-for-development';
    localStorage.setItem('token', demoToken);
  }, []);

  const checkAuthStatus = async () => {
    // Demo mode - always return authenticated state
    setLoading(false);
  };

  const login = async (email, password) => {
    // Demo mode - always successful login
    const mockUser = {
      id: 1,
      email: email || 'demo@example.com',
      name: 'Demo User',
      role: 'admin',
      created_at: new Date().toISOString()
    };
    
    // Set demo token for API requests
    const demoToken = 'demo-jwt-token-for-development';
    localStorage.setItem('token', demoToken);
    
    setUser(mockUser);
    setIsAuthenticated(true);
    
    return mockUser;
  };

  const logout = async () => {
    // Demo mode - logout just resets to demo user
    const mockUser = {
      id: 1,
      email: 'demo@example.com',
      name: 'Demo User',
      role: 'admin',
      created_at: new Date().toISOString()
    };
    
    setUser(mockUser);
    setIsAuthenticated(true);
  };

  const updateUser = (userData) => {
    setUser(prevUser => ({ ...prevUser, ...userData }));
  };

  const changePassword = async (currentPassword, newPassword) => {
    // Demo mode - always successful password change
    return { success: true, message: 'Password changed successfully (demo mode)' };
  };

  const hasRole = (requiredRole) => {
    if (!user || !isAuthenticated) return false;
    
    // Admin has access to everything
    if (user.role === 'admin') return true;
    
    // Check specific role
    return user.role === requiredRole;
  };

  const hasPermission = (permission) => {
    if (!user || !isAuthenticated) return false;
    
    // Define role-based permissions
    const permissions = {
      admin: [
        'view_applications',
        'edit_applications', 
        'approve_applications',
        'manage_products',
        'manage_users',
        'view_audit_logs',
        'override_decisions'
      ],
      staff: [
        'view_applications',
        'edit_applications',
        'approve_applications',
        'view_audit_logs'
      ],
      viewer: [
        'view_applications',
        'view_audit_logs'
      ]
    };
    
    const userPermissions = permissions[user.role] || [];
    return userPermissions.includes(permission);
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    logout,
    updateUser,
    changePassword,
    hasRole,
    hasPermission,
    checkAuthStatus
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;