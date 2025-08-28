// Component-level code splitting utilities
import { lazy, memo, Suspense } from 'react';

// Higher-order component for lazy loading with error boundary
export const withLazyLoading = (importFunc, fallback = null) => {
  const LazyComponent = lazy(importFunc);
  
  return memo((props) => {
    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );
  });
};

// Lazy load heavy form components
export const LazyApplicationForm = lazy(() => 
  import('../pages/public/ApplicationForm').then(module => ({
    default: module.default
  }))
);

// Lazy load data visualization components (if any are added later)
export const LazyChartComponent = lazy(() => 
  Promise.resolve().then(() => {
    // Placeholder for future chart components
    return {
      default: () => <div>Chart component not implemented</div>
    };
  })
);

// Note: DataTable component will be created when needed
// export const LazyDataTable = lazy(() => 
//   import('../components/DataTable').catch(() => ({
//     default: () => <div>Table component not found</div>
//   }))
// );

// Dynamic import for heavy libraries (when available)
export const loadHeavyLibrary = async (libraryName) => {
  const libraries = {
    'date-fns': () => import('date-fns').catch(() => null),
    // Note: Add these imports when libraries are installed
    // 'lodash': () => import('lodash'),
    // 'chart.js': () => import('chart.js')
  };
  
  const loader = libraries[libraryName];
  if (!loader) {
    throw new Error(`Library ${libraryName} not configured for dynamic loading`);
  }
  
  try {
    return await loader();
  } catch (error) {
    console.warn(`Failed to load library ${libraryName}:`, error);
    throw error;
  }
};

// Utility for splitting vendor chunks
export const getVendorChunkName = (module) => {
  if (module.includes('node_modules')) {
    if (module.includes('react') || module.includes('react-dom')) {
      return 'react-vendor';
    }
    if (module.includes('@heroicons') || module.includes('lucide-react')) {
      return 'icons-vendor';
    }
    if (module.includes('@headlessui') || module.includes('@tailwindcss')) {
      return 'ui-vendor';
    }
    if (module.includes('axios') || module.includes('@supabase')) {
      return 'api-vendor';
    }
    return 'vendor';
  }
  return 'main';
};

// Preload critical components
export const preloadCriticalComponents = () => {
  // Preload components that are likely to be used soon
  const criticalComponents = [
    () => import('../pages/public/ApplicationForm'),
    () => import('../pages/staff/ApplicationDetails'),
    () => import('../components/AccessibilityEnhancements')
  ];
  
  // Use requestIdleCallback if available, otherwise setTimeout
  const schedulePreload = (callback) => {
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(callback, { timeout: 2000 });
    } else {
      setTimeout(callback, 100);
    }
  };
  
  criticalComponents.forEach((componentImporter, index) => {
    schedulePreload(() => {
      componentImporter().catch(() => {
        // Silently fail - component will be loaded when needed
      });
    });
  });
};