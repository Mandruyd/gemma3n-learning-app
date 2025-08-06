import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { prompt, schema, model = 'gemma3n:e4b', temperature = 0.3, max_tokens = 1500 } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    if (!schema) {
      return NextResponse.json({ error: 'Schema is required' }, { status: 400 });
    }

    console.log('Generating structured response with:', { model, temperature, max_tokens });
    
    // Configure Ollama host
    const ollamaHost = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    console.log('Using Ollama host:', ollamaHost);
    
    // Use direct HTTP request instead of ollama package to avoid any internal caching/resolution issues
    const response = await fetch(`${ollamaHost}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        format: schema,
        options: {
          temperature,
          num_predict: max_tokens,
          stop: [], // Don't use stop tokens for structured output
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const ollamaResponse = await response.json();

    console.log('Raw Ollama response length:', ollamaResponse.message?.content?.length || 0);
    console.log('Raw Ollama response preview:', (ollamaResponse.message?.content || '').substring(0, 200) + '...');

    // Check if response seems truncated
    const content = (ollamaResponse.message?.content || '').trim();
    if (!content.endsWith('}') && !content.endsWith('"}') && !content.endsWith('"]')) {
      console.warn('Response appears to be truncated:', content.slice(-100));
      return NextResponse.json(
        { 
          error: 'Response was truncated - try reducing the number of items or increasing max_tokens',
          raw: content,
          suggestion: 'Try reducing the number of challenges or increasing max_tokens'
        },
        { status: 422 }
      );
    }

    // Parse the JSON response
    let parsedContent;
    try {
      parsedContent = JSON.parse(content);
    } catch (parseError) {
      console.error('Failed to parse Ollama response as JSON:', content);
      console.error('Parse error:', parseError);
      
      // Try to extract valid JSON if response is truncated
      let jsonStart = content.indexOf('{');
      if (jsonStart !== -1) {
        // Try to find the last complete object
        let braceCount = 0;
        let lastValidIndex = -1;
        
        for (let i = jsonStart; i < content.length; i++) {
          if (content[i] === '{') braceCount++;
          else if (content[i] === '}') {
            braceCount--;
            if (braceCount === 0) {
              lastValidIndex = i;
            }
          }
        }
        
        if (lastValidIndex !== -1) {
          const extractedJson = content.substring(jsonStart, lastValidIndex + 1);
          try {
            parsedContent = JSON.parse(extractedJson);
            console.log('Successfully extracted partial JSON');
          } catch {
            // Still failed, return error
          }
        }
      }
      
      if (!parsedContent) {
        return NextResponse.json(
          { 
            error: 'Invalid JSON response from model', 
            raw: content,
            parseError: parseError instanceof Error ? parseError.message : 'Unknown parse error'
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(parsedContent);
  } catch (error) {
    console.error('Structured Ollama generation error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate structured response', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
