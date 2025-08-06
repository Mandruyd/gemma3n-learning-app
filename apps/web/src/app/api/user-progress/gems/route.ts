import { NextRequest, NextResponse } from 'next/server';
import { UserProgressService } from '@/lib/services/user-progress-db';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

// Input validation schema
const incrementSchema = z.object({
  amount: z.number().min(0).max(1000)
});

// PATCH /api/user-progress/gems
export async function PATCH(request: NextRequest) {
  try {
    // Verify authentication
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

    const validation = incrementSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    // Prevent too many gems at once
    if (validation.data.amount > 50) {
      console.warn(`User ${user.id} tried to add ${validation.data.amount} gems`);
      return NextResponse.json(
        { error: 'Gem increment too large' },
        { status: 400 }
      );
    }
    
    const updateResult = await UserProgressService.incrementGems(
      user.id,
      validation.data.amount
    );

    if (!updateResult) {
      return NextResponse.json(
        { error: 'Update failed' },
        { status: 500 }
      );
    }

    // Remove sensitive fields
    const { profileId, ...safeData } = updateResult;

    return NextResponse.json({ 
      data: safeData,
      success: true 
    });
  } catch (error) {
    console.error('PATCH /api/user-progress/gems error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
