import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { generationId: string; sessionId: string; creatorName: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { generationId, sessionId, creatorName } = body;

  if (!generationId || !sessionId || !creatorName) {
    return NextResponse.json(
      { error: 'generationId, sessionId, and creatorName are required' },
      { status: 400 }
    );
  }

  // Sanitize name (max 50 chars, trim whitespace)
  const sanitizedName = creatorName.trim().slice(0, 50);
  
  if (sanitizedName.length < 1) {
    return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
  }

  // Verify the generation belongs to this session
  const { data: generation, error: genError } = await supabase
    .from('generations')
    .select('id, session_id')
    .eq('id', generationId)
    .single();

  if (genError || !generation) {
    return NextResponse.json({ error: 'Story not found' }, { status: 404 });
  }

  if (generation.session_id !== sessionId) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  // Update the generation with creator name
  const { error: updateError } = await supabase
    .from('generations')
    .update({ creator_name: sanitizedName })
    .eq('id', generationId);

  if (updateError) {
    console.error('Failed to set creator name:', updateError);
    return NextResponse.json({ error: 'Failed to save name' }, { status: 500 });
  }

  // Also update the session's display name for future generations
  await supabase
    .from('anonymous_sessions')
    .update({ display_name: sanitizedName })
    .eq('id', sessionId);

  return NextResponse.json({ success: true, creatorName: sanitizedName });
}
