import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { mapDBToVocabulary, VocabularyFilters } from '@/types/vocabulary';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const filters: VocabularyFilters = {
      languageCode: searchParams.get('language') || undefined,
      masteryLevel: searchParams.get('mastery')?.split(',').map(Number) || undefined,
      partOfSpeech: searchParams.get('partOfSpeech')?.split(',') || undefined,
      tags: searchParams.get('tags')?.split(',') || undefined,
      searchTerm: searchParams.get('search') || undefined,
      needsReview: searchParams.get('needsReview') === 'true',
      sortBy: searchParams.get('sortBy') as any || 'createdAt',
      sortOrder: searchParams.get('sortOrder') as any || 'desc'
    };

    // Build query
    let query = supabase
      .from('user_vocabulary')
      .select('*')
      .eq('user_id', user.id);

    // Apply filters
    if (filters.languageCode) {
      query = query.eq('language_code', filters.languageCode);
    }

    if (filters.masteryLevel && filters.masteryLevel.length > 0) {
      query = query.in('mastery_level', filters.masteryLevel);
    }

    if (filters.partOfSpeech && filters.partOfSpeech.length > 0) {
      query = query.in('part_of_speech', filters.partOfSpeech);
    }

    if (filters.tags && filters.tags.length > 0) {
      query = query.contains('tags', filters.tags);
    }

    if (filters.searchTerm) {
      query = query.or(`word.ilike.%${filters.searchTerm}%,translation.ilike.%${filters.searchTerm}%`);
    }

    if (filters.needsReview) {
      const now = new Date().toISOString();
      query = query.lte('next_review_at', now);
    }

    // Apply sorting
    const sortColumn = filters.sortBy === 'word' ? 'word' :
                      filters.sortBy === 'mastery' ? 'mastery_level' :
                      filters.sortBy === 'nextReview' ? 'next_review_at' :
                      'created_at';
    
    query = query.order(sortColumn, { ascending: filters.sortOrder === 'asc' });

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching vocabulary:', error);
      return NextResponse.json({ error: 'Failed to fetch vocabulary' }, { status: 500 });
    }

    // Map database fields to interface fields
    const vocabulary = data.map(mapDBToVocabulary);

    return NextResponse.json({ data: vocabulary });
  } catch (error) {
    console.error('Unexpected error in GET /api/vocabulary:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    // Validate required fields
    if (!body.word || !body.translation || !body.languageCode) {
      return NextResponse.json({ 
        error: 'Missing required fields: word, translation, languageCode' 
      }, { status: 400 });
    }

    // Prepare data for insertion
    const vocabularyData = {
      user_id: user.id,
      word: body.word,
      translation: body.translation,
      language_code: body.languageCode,
      first_seen_lesson_id: body.firstSeenLessonId,
      part_of_speech: body.partOfSpeech,
      gender: body.gender,
      pronunciation: body.pronunciation,
      tags: body.tags || [],
      notes: body.notes,
      // Set initial spaced repetition values
      next_review_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      review_interval_days: 1,
      ease_factor: 2.5
    };

    const { data, error } = await supabase
      .from('user_vocabulary')
      .insert(vocabularyData)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return NextResponse.json({ 
          error: 'This word already exists in your vocabulary' 
        }, { status: 409 });
      }
      console.error('Error adding vocabulary:', error);
      return NextResponse.json({ error: 'Failed to add vocabulary' }, { status: 500 });
    }

    // Add context if provided
    if (body.exampleSentence) {
      await supabase
        .from('vocabulary_contexts')
        .insert({
          vocabulary_id: data.id,
          context_type: body.contextType || 'lesson',
          example_sentence: body.exampleSentence,
          translation: body.exampleTranslation,
          source_id: body.sourceId
        });
    }

    const vocabulary = mapDBToVocabulary(data);
    return NextResponse.json({ data: vocabulary }, { status: 201 });
  } catch (error) {
    console.error('Unexpected error in POST /api/vocabulary:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    if (!body.id) {
      return NextResponse.json({ error: 'Missing vocabulary ID' }, { status: 400 });
    }

    // Prepare update data
    const updateData: any = {};
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.tags !== undefined) updateData.tags = body.tags;
    if (body.masteryLevel !== undefined) updateData.mastery_level = body.masteryLevel;
    if (body.nextReviewAt !== undefined) updateData.next_review_at = body.nextReviewAt;

    const { data, error } = await supabase
      .from('user_vocabulary')
      .update(updateData)
      .eq('id', body.id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating vocabulary:', error);
      return NextResponse.json({ error: 'Failed to update vocabulary' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Vocabulary not found' }, { status: 404 });
    }

    const vocabulary = mapDBToVocabulary(data);
    return NextResponse.json({ data: vocabulary });
  } catch (error) {
    console.error('Unexpected error in PATCH /api/vocabulary:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Missing vocabulary ID' }, { status: 400 });
    }

    const { error } = await supabase
      .from('user_vocabulary')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error deleting vocabulary:', error);
      return NextResponse.json({ error: 'Failed to delete vocabulary' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unexpected error in DELETE /api/vocabulary:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
