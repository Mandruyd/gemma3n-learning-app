'use client';

import dynamic from 'next/dynamic';
import { Suspense, ComponentType } from 'react';
import { Loader2 } from 'lucide-react';

interface LazyLoadWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function LazyLoadWrapper({ children, fallback }: LazyLoadWrapperProps) {
  return (
    <Suspense
      fallback={
        fallback || (
          <div className="flex items-center justify-center min-h-[200px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )
      }
    >
      {children}
    </Suspense>
  );
}

// Helper function to create lazy loaded components
export function createLazyComponent<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  fallback?: React.ReactNode
) {
  const LazyComponent = dynamic(importFunc, {
    loading: () => (
      fallback || (
        <div className="flex items-center justify-center min-h-[200px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )
    ),
    ssr: true,
  });

  return LazyComponent;
}

// Preload component helper
export function preloadComponent(importFunc: () => Promise<any>) {
  // This will start loading the component in the background
  importFunc();
}
