'use client';

import { useEffect, useCallback } from 'react';

interface PerformanceMetrics {
  fcp?: number; // First Contentful Paint
  lcp?: number; // Largest Contentful Paint
  fid?: number; // First Input Delay
  cls?: number; // Cumulative Layout Shift
  ttfb?: number; // Time to First Byte
}

export function usePerformanceMonitor(componentName?: string) {
  const logPerformance = useCallback((metrics: PerformanceMetrics) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${componentName || 'Component'}:`, metrics);
    }
  }, [componentName]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) {
      return;
    }

    const metrics: PerformanceMetrics = {};

    // Observe paint timing
    try {
      const paintObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            metrics.fcp = Math.round(entry.startTime);
          }
        }
      });
      paintObserver.observe({ entryTypes: ['paint'] });

      // Observe largest contentful paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        metrics.lcp = Math.round(lastEntry.startTime);
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // Observe first input delay
      const fidObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if ('processingStart' in entry && 'startTime' in entry) {
            const fidEntry = entry as PerformanceEventTiming;
            metrics.fid = Math.round(fidEntry.processingStart - fidEntry.startTime);
          }
        }
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Observe layout shift
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
            metrics.cls = Math.round(clsValue * 1000) / 1000;
          }
        }
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // Log metrics after page load
      window.addEventListener('load', () => {
        setTimeout(() => {
          // Get navigation timing
          const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
          if (navigation) {
            metrics.ttfb = Math.round(navigation.responseStart - navigation.requestStart);
          }
          
          logPerformance(metrics);
        }, 2000);
      });

      // Cleanup
      return () => {
        paintObserver.disconnect();
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
      };
    } catch (error) {
      console.error('Performance monitoring error:', error);
    }
  }, [logPerformance]);

  return {
    measureRenderTime: useCallback((callback: () => void) => {
      const startTime = performance.now();
      callback();
      const endTime = performance.now();
      const renderTime = Math.round(endTime - startTime);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Render Time] ${componentName || 'Component'}: ${renderTime}ms`);
      }
      
      return renderTime;
    }, [componentName]),
  };
}

// Helper to measure async operations
export function measureAsyncOperation<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  
  return operation().then(
    (result) => {
      const duration = Math.round(performance.now() - startTime);
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Async Operation] ${operationName}: ${duration}ms`);
      }
      return result;
    },
    (error) => {
      const duration = Math.round(performance.now() - startTime);
      if (process.env.NODE_ENV === 'development') {
        console.error(`[Async Operation Failed] ${operationName}: ${duration}ms`, error);
      }
      throw error;
    }
  );
}
