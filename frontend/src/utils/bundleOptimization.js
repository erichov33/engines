// Bundle optimization utilities and configurations

// Webpack optimization configuration for Create React App
// This would be used if ejecting or using CRACO
export const webpackOptimization = {
  splitChunks: {
    chunks: 'all',
    cacheGroups: {
      // React and React-DOM in separate chunk
      react: {
        test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
        name: 'react-vendor',
        chunks: 'all',
        priority: 20
      },
      // UI libraries
      ui: {
        test: /[\\/]node_modules[\\/](@headlessui|@heroicons|lucide-react)[\\/]/,
        name: 'ui-vendor',
        chunks: 'all',
        priority: 15
      },
      // API and data libraries
      api: {
        test: /[\\/]node_modules[\\/](axios|@supabase)[\\/]/,
        name: 'api-vendor',
        chunks: 'all',
        priority: 15
      },
      // Form libraries
      forms: {
        test: /[\\/]node_modules[\\/](react-hook-form|react-dropzone)[\\/]/,
        name: 'forms-vendor',
        chunks: 'all',
        priority: 15
      },
      // Utility libraries
      utils: {
        test: /[\\/]node_modules[\\/](date-fns|clsx)[\\/]/,
        name: 'utils-vendor',
        chunks: 'all',
        priority: 10
      },
      // Default vendor chunk for remaining node_modules
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: 'vendor',
        chunks: 'all',
        priority: 5
      }
    }
  },
  // Runtime chunk for webpack runtime
  runtimeChunk: {
    name: 'runtime'
  }
};

// Performance monitoring for bundle sizes
export const monitorBundleSize = () => {
  if (process.env.NODE_ENV === 'development') {
    // Monitor bundle size in development
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.entryType === 'navigation') {
          console.log('Bundle load time:', entry.loadEventEnd - entry.loadEventStart, 'ms');
        }
      });
    });
    
    observer.observe({ entryTypes: ['navigation'] });
  }
};

// Tree shaking helpers
export const optimizeImports = {
  // Use specific imports instead of default imports for better tree shaking
  dateUtils: {
    // Instead of: import * as dateFns from 'date-fns'
    // Use: import { format, parseISO } from 'date-fns'
    recommended: 'import { format, parseISO, isValid } from "date-fns"'
  },
  
  heroicons: {
    // Already optimized - using specific imports
    current: 'import { UserIcon, CalendarIcon } from "@heroicons/react/24/outline"'
  },
  
  lodash: {
    // If lodash is added, use specific imports
    recommended: 'import debounce from "lodash/debounce"'
  }
};

// Resource hints for better loading
export const addResourceHints = () => {
  const head = document.head;
  
  // Preconnect to external domains
  const preconnectDomains = [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com'
  ];
  
  preconnectDomains.forEach(domain => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = domain;
    link.crossOrigin = 'anonymous';
    head.appendChild(link);
  });
  
  // DNS prefetch for API domains
  const dnsPrefetchDomains = [
    process.env.REACT_APP_API_URL,
    process.env.REACT_APP_SUPABASE_URL
  ].filter(Boolean);
  
  dnsPrefetchDomains.forEach(domain => {
    const link = document.createElement('link');
    link.rel = 'dns-prefetch';
    link.href = domain;
    head.appendChild(link);
  });
};

// Service Worker for caching optimization
export const optimizeServiceWorker = () => {
  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('SW registered: ', registration);
        })
        .catch((registrationError) => {
          console.log('SW registration failed: ', registrationError);
        });
    });
  }
};

// Image optimization helpers
export const optimizeImages = {
  // Lazy loading for images
  addLazyLoading: () => {
    const images = document.querySelectorAll('img[data-src]');
    
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.classList.remove('lazy');
            imageObserver.unobserve(img);
          }
        });
      });
      
      images.forEach(img => imageObserver.observe(img));
    } else {
      // Fallback for browsers without IntersectionObserver
      images.forEach(img => {
        img.src = img.dataset.src;
      });
    }
  },
  
  // WebP support detection
  supportsWebP: () => {
    return new Promise((resolve) => {
      const webP = new Image();
      webP.onload = webP.onerror = () => {
        resolve(webP.height === 2);
      };
      webP.src = 'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';
    });
  }
};

// Initialize all optimizations
export const initializeBundleOptimizations = () => {
  // Add resource hints
  addResourceHints();
  
  // Monitor bundle performance
  monitorBundleSize();
  
  // Optimize service worker
  optimizeServiceWorker();
  
  // Optimize images
  optimizeImages.addLazyLoading();
  
  console.log('Bundle optimizations initialized');
};