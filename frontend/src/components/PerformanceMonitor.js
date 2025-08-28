import React, { useState, useEffect, useCallback, memo } from 'react';
import { ChartBarIcon, ClockIcon, CpuChipIcon, SignalIcon } from '@heroicons/react/24/outline';

const PerformanceMonitor = memo(() => {
  const [metrics, setMetrics] = useState({
    loadTime: 0,
    renderTime: 0,
    memoryUsage: 0,
    networkLatency: 0,
    bundleSize: 0,
    cacheHitRate: 0,
    errorRate: 0,
    userSatisfaction: 0
  });

  const [isVisible, setIsVisible] = useState(false);
  const [performanceEntries, setPerformanceEntries] = useState([]);

  // Measure Core Web Vitals
  const measureWebVitals = useCallback(() => {
    // Largest Contentful Paint (LCP)
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      
      setMetrics(prev => ({
        ...prev,
        loadTime: Math.round(lastEntry.startTime)
      }));
    });
    
    if ('PerformanceObserver' in window) {
      observer.observe({ entryTypes: ['largest-contentful-paint'] });
    }

    // First Input Delay (FID) simulation
    const measureFID = () => {
      const start = performance.now();
      setTimeout(() => {
        const end = performance.now();
        setMetrics(prev => ({
          ...prev,
          renderTime: Math.round(end - start)
        }));
      }, 0);
    };

    measureFID();
  }, []);

  // Memory usage monitoring
  const measureMemoryUsage = useCallback(() => {
    if ('memory' in performance) {
      const memory = performance.memory;
      const usedMB = Math.round(memory.usedJSHeapSize / 1048576);
      
      setMetrics(prev => ({
        ...prev,
        memoryUsage: usedMB
      }));
    }
  }, []);

  // Network performance monitoring
  const measureNetworkPerformance = useCallback(() => {
    const navigationEntries = performance.getEntriesByType('navigation');
    if (navigationEntries.length > 0) {
      const entry = navigationEntries[0];
      const latency = Math.round(entry.responseStart - entry.requestStart);
      
      setMetrics(prev => ({
        ...prev,
        networkLatency: latency
      }));
    }
  }, []);

  // Bundle size calculation
  const calculateBundleSize = useCallback(() => {
    const resourceEntries = performance.getEntriesByType('resource');
    let totalSize = 0;
    
    resourceEntries.forEach(entry => {
      if (entry.name.includes('.js') || entry.name.includes('.css')) {
        totalSize += entry.transferSize || 0;
      }
    });
    
    setMetrics(prev => ({
      ...prev,
      bundleSize: Math.round(totalSize / 1024) // KB
    }));
  }, []);

  // Performance score calculation
  const calculatePerformanceScore = useCallback(() => {
    const { loadTime, memoryUsage, networkLatency } = metrics;
    
    // Simple scoring algorithm (0-100)
    let score = 100;
    
    // Penalize slow load times
    if (loadTime > 2500) score -= 20;
    else if (loadTime > 1500) score -= 10;
    
    // Penalize high memory usage
    if (memoryUsage > 50) score -= 15;
    else if (memoryUsage > 30) score -= 8;
    
    // Penalize network latency
    if (networkLatency > 200) score -= 15;
    else if (networkLatency > 100) score -= 8;
    
    setMetrics(prev => ({
      ...prev,
      userSatisfaction: Math.max(0, score)
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.loadTime, metrics.memoryUsage, metrics.networkLatency]);

  // Collect all performance entries
  const collectPerformanceEntries = useCallback(() => {
    const entries = performance.getEntries();
    const recentEntries = entries.slice(-10).map(entry => ({
      name: entry.name.split('/').pop() || entry.name,
      type: entry.entryType,
      duration: Math.round(entry.duration || 0),
      startTime: Math.round(entry.startTime)
    }));
    
    setPerformanceEntries(recentEntries);
  }, []);

  // Initialize monitoring
  useEffect(() => {
    const initializeMonitoring = () => {
      measureWebVitals();
      measureMemoryUsage();
      measureNetworkPerformance();
      calculateBundleSize();
      collectPerformanceEntries();
    };

    // Initial measurement
    initializeMonitoring();

    // Periodic updates
    const interval = setInterval(() => {
      measureMemoryUsage();
      collectPerformanceEntries();
    }, 5000);

    return () => clearInterval(interval);
  }, [measureWebVitals, measureMemoryUsage, measureNetworkPerformance, calculateBundleSize, collectPerformanceEntries]);

  // Calculate performance score when metrics change
  useEffect(() => {
    calculatePerformanceScore();
  }, [calculatePerformanceScore]);

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score) => {
    if (score >= 90) return 'bg-green-100';
    if (score >= 70) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors z-50"
        aria-label="Show performance monitor"
      >
        <ChartBarIcon className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-xl border border-gray-200 p-4 w-80 max-h-96 overflow-y-auto z-50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Performance Monitor</h3>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Hide performance monitor"
        >
          ×
        </button>
      </div>

      {/* Performance Score */}
      <div className={`${getScoreBg(metrics.userSatisfaction)} rounded-lg p-3 mb-4`}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Performance Score</span>
          <span className={`text-2xl font-bold ${getScoreColor(metrics.userSatisfaction)}`}>
            {metrics.userSatisfaction}/100
          </span>
        </div>
      </div>

      {/* Core Metrics */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center mb-1">
            <ClockIcon className="w-4 h-4 text-blue-600 mr-1" />
            <span className="text-xs font-medium text-gray-600">Load Time</span>
          </div>
          <span className="text-lg font-semibold text-gray-900">{metrics.loadTime}ms</span>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center mb-1">
            <CpuChipIcon className="w-4 h-4 text-green-600 mr-1" />
            <span className="text-xs font-medium text-gray-600">Memory</span>
          </div>
          <span className="text-lg font-semibold text-gray-900">{metrics.memoryUsage}MB</span>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center mb-1">
            <SignalIcon className="w-4 h-4 text-purple-600 mr-1" />
            <span className="text-xs font-medium text-gray-600">Network</span>
          </div>
          <span className="text-lg font-semibold text-gray-900">{metrics.networkLatency}ms</span>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center mb-1">
            <ChartBarIcon className="w-4 h-4 text-orange-600 mr-1" />
            <span className="text-xs font-medium text-gray-600">Bundle</span>
          </div>
          <span className="text-lg font-semibold text-gray-900">{metrics.bundleSize}KB</span>
        </div>
      </div>

      {/* Recent Performance Entries */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Activity</h4>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {performanceEntries.map((entry, index) => (
            <div key={index} className="flex justify-between items-center text-xs">
              <span className="text-gray-600 truncate flex-1 mr-2">{entry.name}</span>
              <span className="text-gray-500">{entry.duration}ms</span>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Tips */}
      <div className="mt-4 pt-3 border-t border-gray-200">
        <div className="text-xs text-gray-500">
          {metrics.userSatisfaction >= 90 && "🚀 Excellent performance!"}
          {metrics.userSatisfaction >= 70 && metrics.userSatisfaction < 90 && "⚡ Good performance"}
          {metrics.userSatisfaction < 70 && "⚠️ Performance needs improvement"}
        </div>
      </div>
    </div>
  );
});

PerformanceMonitor.displayName = 'PerformanceMonitor';

export default PerformanceMonitor;