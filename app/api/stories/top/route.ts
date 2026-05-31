import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = createServiceClient();

  const { searchParams } = new URL(request.url);
  const limitParam = searchParams.get('limit');
  const limit = Math.min(Math.max(parseInt(limitParam ?? '10', 10), 1), 50);

  // Fetch top stories by like_count
  const { data: stories, error } = await supabase
    .from('generations')
    .select(`
      id,
      share_token,
      chapter_title,
      story_summary,
      like_count,
      creator_name,
      created_at,
      universe_outcomes(display_name, color_hex)
    `)
    .eq('status', 'completed')
    .gt('like_count', 0)
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Failed to fetch top stories:', error);
    return NextResponse.json({ error: 'Failed to fetch stories' }, { status: 500 });
  }

  const formattedStories = stories.map((story) => {
    const outcome = Array.isArray(story.universe_outcomes)
      ? story.universe_outcomes[0]
      : story.universe_outcomes;

    return {
      id: story.id,
      shareToken: story.share_token,
      chapterTitle: story.chapter_title,
      summary: story.story_summary,
      likeCount: story.like_count,
      creatorName: story.creator_name,
      createdAt: story.created_at,
      houseName: outcome?.display_name ?? null,
      houseColor: outcome?.color_hex ?? null,
    };
  });

  return NextResponse.json({ stories: formattedStories });
}
