import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { generationId: string; platform: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  const { generationId, platform } = body;
  if (!generationId || !platform) {
    return NextResponse.json(
      { error: 'generationId and platform are required' },
      { status: 400 },
    );
  }

  const userAgent = request.headers.get('user-agent') ?? null;

  await supabase.from('share_events').insert({
    generation_id: generationId,
    platform,
    user_agent: userAgent,
  });

  return NextResponse.json({ ok: true });
}
