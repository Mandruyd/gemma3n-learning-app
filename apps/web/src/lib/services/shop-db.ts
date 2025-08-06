import { prisma } from '@/lib/prisma';
import type { ShopItem, UserPurchase } from '@prisma/client';

// Extended shop item interface that includes metadata fields
export interface ShopItemWithMetadata extends ShopItem {
  metadata: {
    actionType?: 'activateBoost' | 'addSkips' | 'unlock' | 'cosmetic';
    actionValue?: number;
    durationMinutes?: number;
    imageUrl?: string;
    sortOrder?: number;
    [key: string]: any;
  };
}

export const ShopService = {
  // Get all active shop items
  async getShopItems(): Promise<ShopItemWithMetadata[]> {
    try {
      const items = await prisma.shopItem.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' }
      });
      
      // Sort by metadata.sortOrder if available
      return items.sort((a, b) => {
        const orderA = (a.metadata as any)?.sortOrder ?? 999;
        const orderB = (b.metadata as any)?.sortOrder ?? 999;
        return orderA - orderB;
      }) as ShopItemWithMetadata[];
    } catch (error) {
      console.error('Error fetching shop items:', error);
      return [];
    }
  },

  // Get a single shop item
  async getShopItem(itemId: string): Promise<ShopItemWithMetadata | null> {
    const item = await prisma.shopItem.findUnique({
      where: { id: itemId }
    });
    return item as ShopItemWithMetadata | null;
  },

  // Purchase an item
  async purchaseItem(userId: string, itemId: string): Promise<UserPurchase> {
    // This should be wrapped in a transaction to ensure consistency
    return prisma.$transaction(async (tx) => {
      // Get user's current gems
      const userProgress = await tx.userProgress.findUnique({
        where: { userId },
        select: { gems: true }
      });

      if (!userProgress) {
        throw new Error('User progress not found');
      }

      // Get the shop item
      const shopItem = await tx.shopItem.findUnique({
        where: { id: itemId }
      });

      if (!shopItem || !shopItem.isActive) {
        throw new Error('Shop item not found or inactive');
      }

      // Check if user has enough gems (only if currency is gems)
      if (shopItem.currency === 'gems' && userProgress.gems < shopItem.price) {
        throw new Error('Insufficient gems');
      }

      // Deduct gems if currency is gems
      if (shopItem.currency === 'gems') {
        await tx.userProgress.update({
          where: { userId },
          data: { gems: { decrement: shopItem.price } }
        });
      }

      // Create purchase record
      const purchase = await tx.userPurchase.create({
        data: {
          userId,
          itemId,
          priceAt: shopItem.price,
          metadata: {
            currency: shopItem.currency,
            itemName: shopItem.name
          }
        }
      });

      // Apply item effects
      await applyItemEffects(tx, userId, shopItem as ShopItemWithMetadata);

      return purchase;
    });
  },

  // Get user's purchase history
  async getUserPurchases(userId: string): Promise<(UserPurchase & { shopItem: ShopItem })[]> {
    return prisma.userPurchase.findMany({
      where: { userId },
      include: { shopItem: true },
      orderBy: { purchasedAt: 'desc' }
    });
  }
};

// Helper function to apply item effects
async function applyItemEffects(tx: any, userId: string, item: ShopItemWithMetadata) {
  const metadata = item.metadata || {};
  const actionType = metadata.actionType;
  const actionValue = metadata.actionValue;

  if (!actionType || actionValue === undefined) return;

  switch (actionType) {
    case 'addSkips':
      await tx.userProgress.update({
        where: { userId },
        data: { availableSkips: { increment: actionValue } }
      });
      break;
    
    case 'activateBoost':
      const durationMinutes = metadata.durationMinutes || 30;
      const boostEndTime = Date.now() + durationMinutes * 60 * 1000;
      await tx.userProgress.update({
        where: { userId },
        data: { 
          activeBoostMultiplier: actionValue,
          boostEndTime: BigInt(boostEndTime)
        }
      });
      break;
    
    // Add more effect types as needed
  }
}
