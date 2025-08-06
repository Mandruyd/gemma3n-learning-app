/**
 * Common UI component utilities and patterns
 */

/**
 * Standard button variants used across the app
 */
export const BUTTON_VARIANTS = {
  primary: 'bg-emerald-500 hover:bg-emerald-600 text-white',
  secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-900',
  destructive: 'bg-red-500 hover:bg-red-600 text-white',
  outline: 'border border-gray-300 hover:bg-gray-50 text-gray-700',
  ghost: 'hover:bg-gray-100 text-gray-700',
  teal: 'bg-teal-500 hover:bg-teal-600 text-white',
  green: 'bg-green-500 hover:bg-green-600 text-white',
} as const;

/**
 * Standard card styles used across the app
 */
export const CARD_STYLES = {
  base: 'rounded-lg border border-border bg-card text-card-foreground shadow-sm',
  elevated: 'rounded-lg border border-border bg-card text-card-foreground shadow-md',
  interactive: 'rounded-lg border border-border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow cursor-pointer',
} as const;

/**
 * Standard progress bar styles
 */
export const PROGRESS_STYLES = {
  thin: 'h-1.5 sm:h-2',
  normal: 'h-2 sm:h-3',
  thick: 'h-3 sm:h-4',
} as const;

/**
 * Common animation variants for motion components
 */
export const ANIMATION_VARIANTS = {
  fadeIn: {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  },
  slideUp: {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0 }
  },
  scale: {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 }
  },
  stagger: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  }
} as const;

/**
 * Gets button variant classes
 * @param variant The button variant
 * @returns The corresponding CSS classes
 */
export function getButtonVariant(variant: keyof typeof BUTTON_VARIANTS): string {
  return BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
}

/**
 * Gets card style classes
 * @param style The card style type
 * @returns The corresponding CSS classes
 */
export function getCardStyle(style: keyof typeof CARD_STYLES): string {
  return CARD_STYLES[style] || CARD_STYLES.base;
}
