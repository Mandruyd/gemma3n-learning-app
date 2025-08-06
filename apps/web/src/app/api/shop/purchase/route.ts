import { NextRequest, NextResponse } from 'next/server';
import { ShopService } from '@/lib/services/shop-db';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

// Input validation schema
const purchaseSchema = z.object({
  itemId: z.string().uuid('Invalid item ID format')
});

// POST /api/shop/purchase - Purchase a shop item
export async function POST(request: NextRequest) {
  try {
    // Authentication required
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse and validate input
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON' },
        { status: 400 }
      );
    }

    const validation = purchaseSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validation.error.format()
        },
        { status: 400 }
      );
    }

    // Process the purchase
    try {
      const purchase = await ShopService.purchaseItem(
        user.id,
        validation.data.itemId
      );

      // Get updated user progress
      const { UserProgressService } = await import('@/lib/services/user-progress-db');
      const userProgress = await UserProgressService.getUserProgress(user.id);

      return NextResponse.json({ 
        data: {
          purchase,
          updatedGems: userProgress?.gems || 0
        },
        success: true 
      });
    } catch (purchaseError: any) {
      // Handle specific error cases
      if (purchaseError.message === 'Insufficient gems') {
        return NextResponse.json(
          { error: 'Not enough gems' },
          { status: 400 }
        );
      }
      if (purchaseError.message.includes('not found')) {
        return NextResponse.json(
          { error: 'Item not found' },
          { status: 404 }
        );
      }
      throw purchaseError;
    }
  } catch (error) {
    console.error('POST /api/shop/purchase error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/shop/purchase - Get user's purchase history
export async function GET(request: NextRequest) {
  try {
    // Authentication required
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const purchases = await ShopService.getUserPurchases(user.id);

    return NextResponse.json({ 
      data: purchases,
      success: true 
    });
  } catch (error) {
    console.error('GET /api/shop/purchase error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
