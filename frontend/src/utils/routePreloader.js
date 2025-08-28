// Route preloader utility for better performance
// Preloads critical routes when user hovers over navigation links

const preloadedRoutes = new Set();

// Preload a route component
export const preloadRoute = async (routeImporter) => {
  const routeKey = routeImporter.toString();
  
  if (preloadedRoutes.has(routeKey)) {
    return; // Already preloaded
  }
  
  try {
    await routeImporter();
    preloadedRoutes.add(routeKey);
  } catch (error) {
    console.warn('Failed to preload route:', error);
  }
};

// Preload critical routes based on user role
export const preloadCriticalRoutes = async (userRole) => {
  const criticalRoutes = {
    public: [
      () => import('../pages/public/ApplyPage'),
      () => import('../pages/public/ApplicationStatus')
    ],
    staff: [
      () => import('../pages/staff/Dashboard'),
      () => import('../pages/staff/ApplicationsPageRealtime'),
      () => import('../pages/staff/ApplicationDetails')
    ]
  };
  
  const routes = criticalRoutes[userRole] || criticalRoutes.public;
  
  // Preload routes with a small delay to avoid blocking initial render
  setTimeout(() => {
    routes.forEach(routeImporter => {
      preloadRoute(routeImporter);
    });
  }, 100);
};

// Hook for preloading routes on hover
export const useRoutePreloader = () => {
  const handleMouseEnter = (routeImporter) => {
    preloadRoute(routeImporter);
  };
  
  return { handleMouseEnter };
};

// Intersection Observer for preloading routes when links come into view
export const setupIntersectionPreloader = () => {
  if (typeof IntersectionObserver === 'undefined') {
    return;
  }
  
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const link = entry.target;
          const routeImporter = link.dataset.routeImporter;
          
          if (routeImporter) {
            // This would need to be implemented with a route mapping
            // For now, we'll use the hover approach
          }
        }
      });
    },
    {
      rootMargin: '50px'
    }
  );
  
  // Observe navigation links
  document.querySelectorAll('[data-route-preload]').forEach((link) => {
    observer.observe(link);
  });
  
  return observer;
};