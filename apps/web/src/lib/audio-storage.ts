import { createClient } from '@/lib/supabase/client';
import { speechService, type SpeechProvider, type OpenAIVoice, type LMNTVoice, type ElevenLabsVoice } from './speech-service';

interface GenerateAndUploadAudioParams {
  contentId: string;
  userId: string;
  storyId: string;
  paragraphIndex: number;
  speechProvider: SpeechProvider;
  voice: OpenAIVoice | LMNTVoice | ElevenLabsVoice;
}

export async function generateAndUploadAudio({
  contentId,
  userId,
  storyId,
  paragraphIndex,
  speechProvider,
  voice
}: GenerateAndUploadAudioParams): Promise<string | null> {
  try {
    // Generate audio using the speech service
    const response = await fetch('/api/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contentId,
        provider: speechProvider,
        voice
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Speech API error:', errorData);
      throw new Error('Failed to generate speech');
    }

    // Parse the JSON response
    const responseData = await response.json();
    
    if (!responseData.audio) {
      console.error('No audio data in response:', responseData);
      throw new Error('No audio data received');
    }

    // Convert base64 to blob
    const base64Audio = responseData.audio;
    const binaryString = atob(base64Audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Create audio blob with correct MIME type
    const audioBlob = new Blob([bytes], { type: responseData.mimeType || 'audio/mpeg' });
    
    // Create a unique file path - must start with userId for RLS policy
    const fileName = `${userId}/stories/${storyId}/paragraph-${paragraphIndex}.mp3`;
    
    // Upload to Supabase storage
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from('audio')
      .upload(fileName, audioBlob, {
        contentType: responseData.mimeType || 'audio/mpeg',
        upsert: true
      });

    if (error) {
      console.error('Error uploading audio to Supabase:', error);
      return null;
    }

    // Create a signed URL for private bucket access (valid for 1 year)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('audio')
      .createSignedUrl(fileName, 31536000); // 1 year in seconds

    if (signedUrlError || !signedUrlData) {
      console.error('Error creating signed URL:', signedUrlError);
      return null;
    }

    return signedUrlData.signedUrl;
  } catch (error) {
    console.error('Error generating and uploading audio:', error);
    return null;
  }
}

interface BatchSpeechItem {
  contentId: string;
  provider: string;
  voice: string;
}

interface BatchSpeechResult {
  success: boolean;
  audio?: string;
  mimeType?: string;
  error?: string;
}

interface GenerateAllAudioParams {
  contentIds: (string | null)[];
  userId: string;
  storyId: string;
  speechProvider: SpeechProvider;
  voice: OpenAIVoice | LMNTVoice | ElevenLabsVoice;
  onProgress?: (current: number, total: number) => void;
}

export async function generateAllAudioForStory({
  contentIds,
  userId,
  storyId,
  speechProvider,
  voice,
  onProgress
}: GenerateAllAudioParams): Promise<(string | null)[]> {
  // Filter out null content IDs and prepare batch items
  const batchItems: BatchSpeechItem[] = [];
  const indexMap = new Map<number, number>(); // Maps batch index to original index
  
  contentIds.forEach((contentId, originalIndex) => {
    if (contentId) {
      indexMap.set(batchItems.length, originalIndex);
      batchItems.push({
        contentId,
        provider: speechProvider,
        voice: voice as string
      });
    }
  });

  if (batchItems.length === 0) {
    return contentIds.map(() => null);
  }

  try {
    // Make batch request to generate all audio at once
    const response = await fetch('/api/speech/batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ items: batchItems }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Batch speech API error:', errorData);
      throw new Error('Failed to generate batch speech');
    }

    const { results }: { results: BatchSpeechResult[] } = await response.json();
    
    // Initialize result array with nulls
    const audioUrls: (string | null)[] = new Array(contentIds.length).fill(null);
    const supabase = createClient();
    
    // Process successful results and upload to Supabase
    for (let batchIndex = 0; batchIndex < results.length; batchIndex++) {
      const result = results[batchIndex];
      const originalIndex = indexMap.get(batchIndex)!;
      
      if (onProgress) {
        onProgress(batchIndex + 1, batchItems.length);
      }
      
      if (result.success && result.audio) {
        try {
          // Convert base64 to blob
          const binaryString = atob(result.audio);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          
          // Create audio blob with correct MIME type
          const audioBlob = new Blob([bytes], { type: result.mimeType || 'audio/mpeg' });
          
          // Create a unique file path - must start with userId for RLS policy
          const fileName = `${userId}/stories/${storyId}/paragraph-${originalIndex}.mp3`;
          
          // Upload to Supabase storage
          const { data, error } = await supabase.storage
            .from('audio')
            .upload(fileName, audioBlob, {
              contentType: result.mimeType || 'audio/mpeg',
              upsert: true
            });

          if (error) {
            console.error(`Error uploading audio for paragraph ${originalIndex}:`, error);
            continue;
          }

          // Create a signed URL for private bucket access (valid for 1 year)
          const { data: signedUrlData, error: signedUrlError } = await supabase.storage
            .from('audio')
            .createSignedUrl(fileName, 31536000); // 1 year in seconds

          if (signedUrlError || !signedUrlData) {
            console.error(`Error creating signed URL for paragraph ${originalIndex}:`, signedUrlError);
            continue;
          }

          audioUrls[originalIndex] = signedUrlData.signedUrl;
        } catch (error) {
          console.error(`Error processing audio for paragraph ${originalIndex}:`, error);
        }
      } else {
        console.error(`Failed to generate audio for paragraph ${originalIndex}:`, result.error);
      }
    }
    
    return audioUrls;
  } catch (error) {
    console.error('Error in batch audio generation:', error);
    // Return array of nulls on complete failure
    return contentIds.map(() => null);
  }
}
