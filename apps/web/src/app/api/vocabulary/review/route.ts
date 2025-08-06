import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { mapDBToVocabulary, MasteryLevel, REVIEW_INTERVALS } from '@/types/vocabulary';

// Spaced repetition algorithm (SM-2)
function calculateSpacedRepetition(
  isCorrect: boolean,
  currentMastery: MasteryLevel,
  easeFactor: number,
  timesCorrect: number,
  timesSeen: number
) {
  let newMastery = currentMastery;
  let newEaseFactor = easeFactor;
  let newInterval = 1;

  const accuracy = timesSeen > 0 ? timesCorrect / timesSeen : 0;

  if (isCorrect) {
    // Increase mastery level if consistent correct answers
    if (accuracy >= 0.8 && timesCorrect >= 3 && currentMastery < MasteryLevel.EXPERT) {
      newMastery = Math.min(currentMastery + 1, MasteryLevel.EXPERT) as MasteryLevel;
    }
    
    // Increase ease factor (max 2.5)
    newEaseFactor = Math.min(easeFactor + 0.1, 2.5);
    
    // Calculate interval based on mastery
    newInterval = REVIEW_INTERVALS[newMastery];
  } else {
    // Decrease mastery level if struggling
    if (accuracy < 0.5 && currentMastery > MasteryLevel.NEW) {
      newMastery = Math.max(currentMastery - 1, MasteryLevel.NEW) as MasteryLevel;
    }
    
    // Decrease ease factor (min 1.3)
    newEaseFactor = Math.max(easeFactor - 0.2, 1.3);
    
    // Reset to shorter interval
    newInterval = Math.max(1, Math.floor(REVIEW_INTERVALS[newMastery] / 2));
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + newInterval);

  return {
    masteryLevel: newMastery,
    easeFactor: newEaseFactor,
    reviewIntervalDays: newInterval,
    nextReviewAt: nextReviewDate.toISOString()
  };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '20');
    const languageCode = searchParams.get('language');

    const now = new Date().toISOString();

    // Build query for words due for review
    let query = supabase
      .from('user_vocabulary')
      .select('*')
      .eq('user_id', user.id)
      .lte('next_review_at', now)
      .order('next_review_at', { ascending: true })
      .limit(limit);

    if (languageCode) {
      query = query.eq('language_code', languageCode);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching review vocabulary:', error);
      return NextResponse.json({ error: 'Failed to fetch review vocabulary' }, { status: 500 });
    }

    // Map database fields to interface fields
    const vocabulary = data.map(mapDBToVocabulary);

    return NextResponse.json({ data: vocabulary });
  } catch (error) {
    console.error('Unexpected error in GET /api/vocabulary/review:', error);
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
    const { vocabularyId, isCorrect } = body;

    if (!vocabularyId || isCorrect === undefined) {
      return NextResponse.json({ 
        error: 'Missing required fields: vocabularyId, isCorrect' 
      }, { status: 400 });
    }

    // Fetch current vocabulary item
    const { data: vocabItem, error: fetchError } = await supabase
      .from('user_vocabulary')
      .select('*')
      .eq('id', vocabularyId)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !vocabItem) {
      return NextResponse.json({ error: 'Vocabulary item not found' }, { status: 404 });
    }

    // Calculate new spaced repetition values
    const newTimesCorrect = vocabItem.times_correct + (isCorrect ? 1 : 0);
    const newTimesSeen = vocabItem.times_seen + 1;
    
    const spacedRepResult = calculateSpacedRepetition(
      isCorrect,
      vocabItem.mastery_level,
      vocabItem.ease_factor,
      newTimesCorrect,
      newTimesSeen
    );

    // Update vocabulary item
    const updateData = {
      times_seen: newTimesSeen,
      times_correct: newTimesCorrect,
      mastery_level: spacedRepResult.masteryLevel,
      ease_factor: spacedRepResult.easeFactor,
      review_interval_days: spacedRepResult.reviewIntervalDays,
      next_review_at: spacedRepResult.nextReviewAt,
      last_reviewed_at: new Date().toISOString(),
      confidence_score: newTimesSeen > 0 ? newTimesCorrect / newTimesSeen : 0
    };

    const { data, error: updateError } = await supabase
      .from('user_vocabulary')
      .update(updateData)
      .eq('id', vocabularyId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating vocabulary:', updateError);
      return NextResponse.json({ error: 'Failed to update vocabulary' }, { status: 500 });
    }

    const vocabulary = mapDBToVocabulary(data);
    
    return NextResponse.json({ 
      data: vocabulary,
      result: {
        correct: isCorrect,
        newMasteryLevel: spacedRepResult.masteryLevel,
        newInterval: spacedRepResult.reviewIntervalDays,
        nextReviewDate: spacedRepResult.nextReviewAt
      }
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/vocabulary/review:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
