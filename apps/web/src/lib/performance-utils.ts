// Memoization decorator for expensive computations
export function memoize<T extends (...args: any[]) => any>(fn: T): T {
  const cache = new Map();
  
  return ((...args: Parameters<T>) => {
    const key = JSON.stringify(args);
    
    if (cache.has(key)) {
      return cache.get(key);
    }
    
    const result = fn(...args);
    cache.set(key, result);
    
    // Limit cache size to prevent memory leaks
    if (cache.size > 100) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    
    return result;
  }) as T;
}

// Request deduplication for API calls
const pendingRequests = new Map<string, Promise<any>>();

export async function dedupeRequest<T>(
  key: string,
  requestFn: () => Promise<T>
): Promise<T> {
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }
  
  const promise = requestFn()
    .then(result => {
      pendingRequests.delete(key);
      return result;
    })
    .catch(error => {
      pendingRequests.delete(key);
      throw error;
    });
  
  pendingRequests.set(key, promise);
  return promise;
}

// Batch updates for better performance
export function batchUpdates<T>(
  updateFn: (items: T[]) => void,
  delay: number = 16 // ~60fps
) {
  let items: T[] = [];
  let timeoutId: NodeJS.Timeout | null = null;
  
  return (item: T) => {
    items.push(item);
    
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      updateFn(items);
      items = [];
      timeoutId = null;
    }, delay);
  };
}

// Intersection Observer for lazy loading
export function createLazyLoader(
  onIntersect: (entry: IntersectionObserverEntry) => void,
  options?: IntersectionObserverInit
) {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        onIntersect(entry);
        observer.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: '50px',
    ...options
  });
  
  return observer;
}

// Prefetch data for better perceived performance
export function prefetchData(urls: string[]) {
  if (typeof window === 'undefined') return;
  
  urls.forEach(url => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    document.head.appendChild(link);
  });
}

// Resource hints for critical resources
export function addResourceHints(resources: Array<{ url: string; as?: string }>) {
  if (typeof window === 'undefined') return;
  
  resources.forEach(({ url, as }) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = url;
    if (as) link.as = as;
    document.head.appendChild(link);
  });
}
