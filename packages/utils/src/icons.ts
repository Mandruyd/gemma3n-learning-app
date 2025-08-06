/**
 * Icon mapping utility functions
 */

// Define the icon mapping type
export type IconName = string;
export type IconComponent = any; // React.ComponentType<any> but without React dependency

/**
 * Icon mapping configuration for common icon name variations
 */
export const ICON_MAPPINGS: Record<string, string> = {
  'Apple': 'Cherry', // Use Cherry instead of Apple
  'Clock': 'Clock',
  'Coffee': 'Coffee', 
  'Carrot': 'Carrot',
  'Dumbbell': 'Dumbbell',
  'HeartPulse': 'HeartPulse',
  'Pizza': 'Pizza',
  'Salad': 'Salad',
  'Timer': 'Timer',
  'Utensils': 'Utensils',
  'Activity': 'Activity',
  'Smile': 'Smile',
  'Hash': 'Hash',
  'Palette': 'Palette',
  'Eye': 'Eye',
  'Users': 'Users',
  'Heart': 'Heart',
  'MapPin': 'MapPin',
  'MessageCircle': 'MessageCircle',
  'BookOpen': 'BookOpen',
  'Globe': 'Globe',
  'HelpCircle': 'HelpCircle'
};

/**
 * Maps an icon name to the appropriate icon component
 * @param iconName The icon name to map
 * @param iconsLibrary The icons library object (e.g., from lucide-react)
 * @param fallbackIcon The fallback icon to use if mapping fails
 * @returns The appropriate icon component
 */
export function mapIconName(
  iconName: string,
  iconsLibrary: Record<string, IconComponent>,
  fallbackIcon: IconComponent
): IconComponent {
  // Check if we have a mapping for this icon name
  const mappedName = ICON_MAPPINGS[iconName] || iconName;
  
  // Try to get the icon from the library
  const IconComponent = iconsLibrary[mappedName];
  
  if (IconComponent && typeof IconComponent === 'function') {
    return IconComponent;
  }
  
  // Log warning and return fallback
  console.warn(`Icon "${iconName}" not found, using fallback icon`);
  return fallbackIcon;
}
