import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { supabaseUserId: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  const { supabaseUserId } = body;
  if (!supabaseUserId) {
    return NextResponse.json(
      { error: 'supabaseUserId is required' },
      { status: 400 },
    );
  }

  const { data: existing } = await supabase
    .from('anonymous_sessions')
    .select('id')
    .eq('supabase_user_id', supabaseUserId)
    .single();

  if (existing) {
    await supabase
      .from('anonymous_sessions')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', existing.id);

    return NextResponse.json({ sessionId: existing.id });
  }

  const { data: created, error } = await supabase
    .from('anonymous_sessions')
    .insert({ supabase_user_id: supabaseUserId })
    .select('id')
    .single();

  if (error || !created) {
    console.error('Failed to create session:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 },
    );
  }

  return NextResponse.json({ sessionId: created.id });
}
