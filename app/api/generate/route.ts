import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { nanoid } from 'nanoid';
import { createServiceClient } from '@/lib/supabase/server';
import { buildPrompt } from '@/lib/generate/prompt';
import { parseAiOutput } from '@/lib/generate/parse';
import { validateUserPrompt } from '@/lib/generate/validate';

const AI_PROVIDER = 'anthropic';
const AI_MODEL = 'claude-sonnet-4-6';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: {
    paymentId: string;
    sessionId: string;
    universeId: string;
    promptId?: string;
    customTwist?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { paymentId, sessionId, universeId, promptId, customTwist } = body;

  const bypassPayment = process.env.BYPASS_PAYMENT === 'true';

  if ((!bypassPayment && !paymentId) || !sessionId || !universeId) {
    return NextResponse.json(
      { error: 'paymentId, sessionId, and universeId are required' },
      { status: 400 },
    );
  }

  // 1. Validate custom user input before doing anything expensive
  const isCustomScenario = !promptId && !!customTwist;
  const hasCustomTwist = !!promptId && !!customTwist;

  if (isCustomScenario || hasCustomTwist) {
    const validation = await validateUserPrompt(customTwist!);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.reason ?? 'Your prompt is not valid for this app.' },
        { status: 422 },
      );
    }
  }

  if (!bypassPayment) {
    // 2. Verify payment is succeeded and belongs to this session
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id, status, session_id')
      .eq('id', paymentId)
      .eq('session_id', sessionId)
      .single();

    if (paymentError || !payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    if (payment.status !== 'succeeded') {
      return NextResponse.json(
        { error: 'Payment has not succeeded' },
        { status: 402 },
      );
    }

    // 3. Ensure payment hasn't already been used for a completed generation
    const { data: existingGeneration } = await supabase
      .from('generations')
      .select('id, status')
      .eq('payment_id', paymentId)
      .single();

    if (existingGeneration && existingGeneration.status === 'completed') {
      return NextResponse.json(
        { error: 'Payment already used for a completed generation' },
        { status: 409 },
      );
    }
  }

  // 4. Load prompt body if promptId provided
  let promptBody: string | null = null;
  if (promptId) {
    const { data: prompt } = await supabase
      .from('pre_configured_prompts')
      .select('body')
      .eq('id', promptId)
      .eq('is_active', true)
      .single();
    promptBody = prompt?.body ?? null;
  }

  // 5. Load universe outcomes for house assignment instructions
  const { data: outcomes } = await supabase
    .from('universe_outcomes')
    .select('id, outcome_key, display_name, description')
    .eq('universe_id', universeId)
    .order('sort_order');

  const houseList = outcomes
    ?.map(o => `- ${o.display_name}: ${o.description}`)
    .join('\n');

  // 6. Build the final prompt
  const baseScenario =
    promptBody ??
    customTwist ??
    'Write an original Harry Potter story continuation.';
  const finalPromptSent = buildPrompt(
    baseScenario,
    promptId ? customTwist : undefined,
    houseList ?? '',
  );

  // 7. Create generation row as 'processing'
  const shareToken = nanoid(10);
  const { data: generation, error: insertError } = await supabase
    .from('generations')
    .insert({
      session_id: sessionId,
      payment_id: bypassPayment ? null : paymentId,
      universe_id: universeId,
      prompt_id: promptId ?? null,
      share_token: shareToken,
      custom_twist: customTwist ?? null,
      final_prompt_sent: finalPromptSent,
      status: 'processing',
    })
    .select('id')
    .single();

  if (insertError || !generation) {
    console.error('Failed to insert generation:', insertError);
    return NextResponse.json(
      { error: 'Failed to create generation' },
      { status: 500 },
    );
  }

  // 8. Call the AI via Vercel AI SDK
  const startTime = Date.now();
  let aiText: string;
  let usage: { inputTokens?: number; outputTokens?: number } | undefined;

  try {
    const result = await generateText({
      model: anthropic(AI_MODEL),
      messages: [{ role: 'user', content: finalPromptSent }],
      maxOutputTokens: 1800,
    });
    aiText = result.text;
    usage = result.usage;
  } catch (err) {
    console.error('AI request failed:', err);
    await supabase
      .from('generations')
      .update({ status: 'failed' })
      .eq('id', generation.id);
    return NextResponse.json({ error: 'AI request failed' }, { status: 502 });
  }

  const latencyMs = Date.now() - startTime;

  // 9. Parse AI output
  const parsed = parseAiOutput(aiText, outcomes ?? []);

  // 10. Update generation to completed
  const { error: updateError } = await supabase
    .from('generations')
    .update({
      outcome_id: parsed.outcomeId,
      chapter_title: parsed.chapterTitle,
      story_full: parsed.storyFull,
      story_summary: parsed.storySummary,
      prompt_tokens: usage?.inputTokens ?? null,
      completion_tokens: usage?.outputTokens ?? null,
      latency_ms: latencyMs,
      ai_provider: AI_PROVIDER,
      ai_model_version: AI_MODEL,
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', generation.id);

  if (updateError) {
    console.error('Failed to update generation:', updateError);
    return NextResponse.json(
      { error: 'Failed to save generation' },
      { status: 500 },
    );
  }

  return NextResponse.json({
    generationId: generation.id,
    shareToken,
    houseKey: parsed.houseKey,
    chapterTitle: parsed.chapterTitle,
    storySummary: parsed.storySummary,
    storyFull: parsed.storyFull,
  });
}
