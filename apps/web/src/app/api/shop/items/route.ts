import { NextRequest, NextResponse } from 'next/server';
import { ShopService } from '@/lib/services/shop-db';
import { createClient } from '@/lib/supabase/server';

// GET /api/shop/items - Get all available shop items
export async function GET(request: NextRequest) {
  try {
    // Authentication is optional for viewing items
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get shop items
    const items = await ShopService.getShopItems();
    
    // Add user-specific data if authenticated
    let userGems = 0;
    if (user) {
      const { UserProgressService } = await import('@/lib/services/user-progress-db');
      const userProgress = await UserProgressService.getUserProgress(user.id);
      userGems = userProgress?.gems || 0;
    }

    return NextResponse.json({ 
      data: {
        items: items || [],
        userGems: user ? userGems : null
      },
      authenticated: !!user,
      success: true 
    });
  } catch (error) {
    console.error('GET /api/shop/items error:', error);
    // Return empty items array instead of 500 error
    return NextResponse.json({ 
      data: {
        items: [],
        userGems: null
      },
      authenticated: false,
      success: false,
      error: 'Failed to load shop items' 
    });
  }
}
