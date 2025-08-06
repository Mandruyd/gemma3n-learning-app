import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { verifyAuth } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    
    // For unauthenticated users, return empty array (they use localStorage)
    if (!auth) {
      return NextResponse.json({ data: [], anonymous: true });
    }

    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const contentType = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    let query = supabase
      .from('saved_content')
      .select('*')
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (contentType) {
      query = query.eq('content_type', contentType);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch saved content' }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const body = await request.json();
    const { contentType, title, content, metadata, tags = [], audioUrls } = body;

    if (!contentType || !title || !content || !metadata) {
      return NextResponse.json({ 
        error: 'Missing required fields: contentType, title, content, metadata' 
      }, { status: 400 });
    }

    // For unauthenticated users, return success but indicate they should use localStorage
    if (!auth) {
      // Create a mock response that matches the expected format
      const mockResponse = {
        id: `local_${Date.now()}`,
        user_id: 'anonymous',
        content_type: contentType,
        title,
        content,
        metadata,
        audio_urls: audioUrls || null,
        is_favorite: false,
        tags,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: new Date().toISOString()
      };
      
      return NextResponse.json({ 
        data: mockResponse, 
        anonymous: true,
        message: 'Content saved locally. Sign in to sync across devices.' 
      });
    }

    const supabase = await createClient();

    // Extract audioUrls from content if present (for backward compatibility)
    let finalAudioUrls = audioUrls;
    if (!finalAudioUrls && content.audioUrls) {
      finalAudioUrls = content.audioUrls;
    }

    const { data, error } = await supabase
      .from('saved_content')
      .insert({
        user_id: auth.userId,
        content_type: contentType,
        title,
        content,
        metadata,
        tags,
        audio_urls: finalAudioUrls || null
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Failed to save content' }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing content ID' }, { status: 400 });
    }

    // For unauthenticated users, return success but indicate they should use localStorage
    if (!auth) {
      // Create a mock response that matches the expected format
      const mockResponse = {
        id,
        user_id: 'anonymous',
        content_type: updates.content_type || 'assistant_chat',
        title: updates.title || 'Local Content',
        content: updates.content || {},
        metadata: updates.metadata || {},
        audio_urls: updates.audio_urls || null,
        is_favorite: updates.is_favorite || false,
        tags: updates.tags || [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: new Date().toISOString()
      };
      
      return NextResponse.json({ 
        data: mockResponse, 
        anonymous: true,
        message: 'Content updated locally. Sign in to sync across devices.' 
      });
    }

    const supabase = await createClient();

    // Update last accessed time
    updates.last_accessed_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('saved_content')
      .update(updates)
      .eq('id', id)
      .eq('user_id', auth.userId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Failed to update content' }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing content ID' }, { status: 400 });
    }

    // For unauthenticated users, return success but indicate they should use localStorage
    if (!auth) {
      return NextResponse.json({ 
        success: true, 
        anonymous: true,
        message: 'Content deleted locally. Sign in to sync across devices.' 
      });
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('saved_content')
      .delete()
      .eq('id', id)
      .eq('user_id', auth.userId);

    if (error) {
      return NextResponse.json({ error: 'Failed to delete content' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
