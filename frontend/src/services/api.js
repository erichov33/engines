import axios from 'axios';
import { supabase } from './supabase';

// Create axios instance with base configuration
const baseURL = '/api';
console.log('API Base URL:', baseURL);
console.log('Environment variables:', process.env);

const api = axios.create({
  baseURL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    console.log('Making API request:', config.method?.toUpperCase(), config.url, config.params);
    
    // Add JWT token if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => {
    console.log('API response received:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API request failed:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.message,
      response: error.response?.data
    });
    
    // Demo mode - no 401 redirects needed
    if (error.response?.status === 401) {
      console.log('401 error in demo mode - continuing without redirect');
    }
    
    // Handle network errors
    if (!error.response) {
      error.message = 'Network error. Please check your connection.';
    }
    
    return Promise.reject(error);
  }
);

// API service methods
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
  createUser: (userData) => api.post('/auth/register', userData),
  getUsers: () => api.get('/auth/users')
};

export const applicationsAPI = {
  // Public endpoints
  submit: (formData) => {
    return api.post('/applications', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  checkStatus: (applicationId, phone) => {
    return api.get(`/applications/${applicationId}/status`, {
      params: { phone }
    });
  },
  
  // Staff endpoints
  getAll: async (params = {}) => {
    console.log('getAll called with params:', params);
    try {
      const response = await api.get('/applications', { params });
      console.log('getAll response:', response);
      return response;
    } catch (error) {
      console.error('getAll error:', error);
      throw error;
    }
  },
  getById: (id) => api.get(`/applications/${id}`),
  verify: (id, verificationData) => api.post(`/applications/${id}/verify`, verificationData),
  updateStatus: (id, statusData) => api.patch(`/applications/${id}/status`, statusData),
  addNote: (id, note) => api.post(`/applications/${id}/notes`, { note }),
  getDecision: (id) => api.get(`/applications/${id}/decision`),
  overrideDecision: (id, decisionData) => api.post(`/applications/${id}/override`, decisionData),
  
  // Supabase-based methods for real-time functionality
  supabase: {
    // Get all applications using Supabase
    getAll: async (filters = {}) => {
      try {
         let query = supabase
          .from('applications')
          .select(`
            id,
            applicant_name,
            applicant_email,
            applicant_phone,
            product_type,
            loan_amount,
            status,
            created_at,
            updated_at,
            verification_status,
            risk_score
          `);
        
        // Apply filters
        if (filters.status && filters.status !== 'all') {
          query = query.eq('status', filters.status);
        }
        if (filters.product_type && filters.product_type !== 'all') {
          query = query.eq('product_type', filters.product_type);
        }
        if (filters.search) {
          query = query.ilike('applicant_name', `%${filters.search}%`);
        }
        if (filters.date_from) {
          query = query.gte('created_at', filters.date_from);
        }
        if (filters.date_to) {
          query = query.lte('created_at', filters.date_to);
        }
        
        // Apply sorting
        const sortBy = filters.sortBy || 'created_at';
        const sortOrder = filters.sortOrder === 'asc';
        query = query.order(sortBy, { ascending: sortOrder });
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Supabase query error:', error);
          throw error;
        }
        
        return data;
      } catch (error) {
        console.error('Failed to fetch applications with Supabase:', error);
        throw error;
      }
    },
    
    // Get single application by ID using Supabase
    getById: async (id) => {
      try {
         const { data, error } = await supabase
          .from('applications')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          console.error('Supabase query error:', error);
          throw error;
        }
        
        return data;
      } catch (error) {
        console.error('Failed to fetch application with Supabase:', error);
        throw error;
      }
    },
    
    // Update application status using Supabase
    updateStatus: async (id, status, notes = '') => {
      try {
         const { data, error } = await supabase
          .from('applications')
          .update({ 
            status, 
            updated_at: new Date().toISOString(),
            review_notes: notes
          })
          .eq('id', id)
          .select()
          .single();
        
        if (error) {
          console.error('Supabase update error:', error);
          throw error;
        }
        
        return data;
      } catch (error) {
        console.error('Failed to update application with Supabase:', error);
        throw error;
      }
    }
  }
};

export const productsAPI = {
  getAll: (params = {}) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getRecommendations: (applicationId) => api.get(`/products/recommendations/${applicationId}`),
  create: (productData) => api.post('/products', productData),
  update: (id, productData) => api.put(`/products/${id}`, productData),
  delete: (id) => api.delete(`/products/${id}`),
  getStats: () => api.get('/products/stats/summary')
};

export const auditAPI = {
  getLogs: (params = {}) => api.get('/audit-logs', { params }),
  getStats: () => api.get('/audit-logs/stats')
};

// File upload helper
export const uploadFile = (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  
  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    }
  });
};

// Error handling helper
export const handleAPIError = (error) => {
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    
    switch (status) {
      case 400:
        return data.message || 'Invalid request. Please check your input.';
      case 401:
        return 'Authentication required. Please log in.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'The requested resource was not found.';
      case 409:
        return data.message || 'A conflict occurred. The resource may already exist.';
      case 422:
        return data.message || 'Validation failed. Please check your input.';
      case 429:
        return 'Too many requests. Please try again later.';
      case 500:
        return 'Server error. Please try again later.';
      default:
        return data.message || 'An unexpected error occurred.';
    }
  } else if (error.request) {
    // Network error
    return 'Network error. Please check your connection and try again.';
  } else {
    // Other error
    return error.message || 'An unexpected error occurred.';
  }
};

// Request timeout helper
export const createTimeoutPromise = (timeout = 10000) => {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('Request timeout'));
    }, timeout);
  });
};

// Retry helper for failed requests
export const retryRequest = async (requestFn, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await requestFn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      
      // Don't retry on client errors (4xx)
      if (error.response?.status >= 400 && error.response?.status < 500) {
        throw error;
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }
};

export default api;