'use client';

import { useEffect, useRef, useState } from 'react';

export function useStickyObserver() {
  const [isStuck, setIsStuck] = useState(false);
  const [stickyHeight, setStickyHeight] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Measure the sticky element's height for spacing calculations
    const updateHeight = () => {
      const rect = element.getBoundingClientRect();
      setStickyHeight(rect.height);
    };

    // Initial measurement
    updateHeight();

    // Update on resize
    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(element);

    const observer = new IntersectionObserver(
      ([entry]) => {
        // More precise sticky detection
        const { boundingClientRect, rootBounds } = entry;
        
        if (!rootBounds) return;

        // Element is stuck when it's at the sticky position
        const stickyTopPosition = 72; // 4.5rem in pixels
        const tolerance = 3; // Increased tolerance for edge cases
        const isCurrentlyStuck = boundingClientRect.top <= stickyTopPosition + tolerance && 
                                boundingClientRect.top >= stickyTopPosition - tolerance;
        
        setIsStuck(isCurrentlyStuck);

        // Toggle stuck class on the element for CSS styling
        if (element) {
          if (isCurrentlyStuck) {
            element.classList.add('stuck');
          } else {
            element.classList.remove('stuck');
          }
        }
      },
      {
        root: null,
        rootMargin: '-70px 0px -30% 0px', // Adjusted to handle sections with less content
        threshold: [0, 0.1, 0.5, 0.9, 1]
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
      resizeObserver.disconnect();
    };
  }, [stickyHeight]);

  return { ref, isStuck, stickyHeight };
}
