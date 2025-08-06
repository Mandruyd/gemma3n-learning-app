'use client';

import NumberFlow from '@number-flow/react';
import { cn } from '@/lib/utils';

interface AnimatedNumberProps {
  value: number;
  className?: string;
  locales?: string | string[];
  suffix?: string;
  prefix?: string;
  decimals?: number;
}

export function AnimatedNumber({ 
  value, 
  className,
  locales = 'en-US',
  suffix = '',
  prefix = '',
  decimals
}: AnimatedNumberProps) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      {prefix && <span>{prefix}</span>}
      <NumberFlow
        value={value}
        locales={locales}
        transformTiming={{
          duration: 600,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
        }}
        {...(decimals !== undefined && { 
          format: { 
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals 
          }
        })}
      />
      {suffix && <span>{suffix}</span>}
    </span>
  );
}
