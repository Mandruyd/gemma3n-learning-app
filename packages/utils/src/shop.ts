/**
 * Shop item utility functions
 */

// Shop item types
export type ShopItemType = 'boost' | 'skip' | 'cosmetic' | 'premium';

/**
 * Maps shop item types to their corresponding icon names
 */
export const SHOP_ITEM_ICONS: Record<string, string> = {
  'boost': 'Zap',
  'skip': 'Shield', 
  'cosmetic': 'Sparkles',
  'premium': 'Star',
};

/**
 * Maps shop item types to their corresponding color classes
 */
export const SHOP_ITEM_COLORS: Record<string, string> = {
  'boost': 'bg-yellow-500/10 text-yellow-500',
  'skip': 'bg-blue-500/10 text-blue-500',
  'cosmetic': 'bg-purple-500/10 text-purple-500',
  'premium': 'bg-orange-500/10 text-orange-500',
};

/**
 * Gets the icon name for a shop item type
 * @param itemType The shop item type
 * @returns The icon name or default 'Gift'
 */
export function getShopItemIconName(itemType: string): string {
  return SHOP_ITEM_ICONS[itemType] || 'Gift';
}

/**
 * Gets the color classes for a shop item type
 * @param itemType The shop item type 
 * @returns The color classes or default green
 */
export function getShopItemColor(itemType: string): string {
  return SHOP_ITEM_COLORS[itemType] || 'bg-green-500/10 text-green-500';
}
