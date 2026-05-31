import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { generationId: string; sessionId: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { generationId, sessionId } = body;

  if (!generationId || !sessionId) {
    return NextResponse.json(
      { error: 'generationId and sessionId are required' },
      { status: 400 }
    );
  }

  // Verify the session exists
  const { data: session, error: sessionError } = await supabase
    .from('anonymous_sessions')
    .select('id')
    .eq('id', sessionId)
    .single();

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
  }

  // Get the generation
  const { data: generation, error: genError } = await supabase
    .from('generations')
    .select('id, session_id, like_count')
    .eq('id', generationId)
    .eq('status', 'completed')
    .single();

  if (genError || !generation) {
    return NextResponse.json({ error: 'Story not found' }, { status: 404 });
  }

  // Prevent liking own story (bypassed in test mode)
  const bypassSelfLike = process.env.BYPASS_PAYMENT === 'true';
  if (!bypassSelfLike && generation.session_id === sessionId) {
    return NextResponse.json(
      { error: 'You cannot like your own story' },
      { status: 403 }
    );
  }

  // Check if already liked
  const { data: existingRating } = await supabase
    .from('story_ratings')
    .select('id')
    .eq('generation_id', generationId)
    .eq('session_id', sessionId)
    .single();

  if (existingRating) {
    // Unlike: remove the rating
    const { error: deleteError } = await supabase
      .from('story_ratings')
      .delete()
      .eq('id', existingRating.id);

    if (deleteError) {
      console.error('Failed to unlike story:', deleteError);
      return NextResponse.json({ error: 'Failed to unlike story' }, { status: 500 });
    }

    // Fetch updated like count
    const { data: updated } = await supabase
      .from('generations')
      .select('like_count')
      .eq('id', generationId)
      .single();

    return NextResponse.json({
      liked: false,
      likeCount: updated?.like_count ?? generation.like_count - 1,
    });
  } else {
    // Like: add a rating
    const { error: insertError } = await supabase
      .from('story_ratings')
      .insert({ generation_id: generationId, session_id: sessionId });

    if (insertError) {
      console.error('Failed to like story:', insertError);
      return NextResponse.json({ error: 'Failed to like story' }, { status: 500 });
    }

    // Fetch updated like count
    const { data: updated } = await supabase
      .from('generations')
      .select('like_count')
      .eq('id', generationId)
      .single();

    return NextResponse.json({
      liked: true,
      likeCount: updated?.like_count ?? generation.like_count + 1,
    });
  }
}

// GET: Check if current session has liked a story
export async function GET(request: NextRequest) {
  const supabase = createServiceClient();

  const { searchParams } = new URL(request.url);
  const generationId = searchParams.get('generationId');
  const sessionId = searchParams.get('sessionId');

  if (!generationId || !sessionId) {
    return NextResponse.json(
      { error: 'generationId and sessionId are required' },
      { status: 400 }
    );
  }

  // Get generation info
  const { data: generation, error: genError } = await supabase
    .from('generations')
    .select('id, session_id, like_count')
    .eq('id', generationId)
    .eq('status', 'completed')
    .single();

  if (genError || !generation) {
    return NextResponse.json({ error: 'Story not found' }, { status: 404 });
  }

  // Check if this session has liked the story
  const { data: rating } = await supabase
    .from('story_ratings')
    .select('id')
    .eq('generation_id', generationId)
    .eq('session_id', sessionId)
    .single();

  return NextResponse.json({
    liked: !!rating,
    likeCount: generation.like_count,
    isOwner: generation.session_id === sessionId,
  });
}
