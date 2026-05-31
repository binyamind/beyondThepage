import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getPolar } from '@/lib/polar';

const AMOUNT_CENTS = 200;
const CURRENCY = 'usd';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { sessionId: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  const { sessionId } = body;
  if (!sessionId) {
    return NextResponse.json(
      { error: 'sessionId is required' },
      { status: 400 },
    );
  }

  const { data: session } = await supabase
    .from('anonymous_sessions')
    .select('id')
    .eq('id', sessionId)
    .single();

  if (!session) {
    return NextResponse.json(
      { error: 'Session not found' },
      { status: 404 },
    );
  }

  const polar = getPolar();

  let checkout: { id: string; url: string };
  try {
    checkout = await polar.checkouts.create({
      products: [process.env.POLAR_PRODUCT_ID!],
      metadata: { session_id: sessionId },
      embedOrigin: process.env.NEXT_PUBLIC_APP_URL,
    });
  } catch (err) {
    console.error('Polar checkout creation failed:', err);
    return NextResponse.json(
      { error: 'Failed to create checkout' },
      { status: 502 },
    );
  }

  const { data: payment, error } = await supabase
    .from('payments')
    .insert({
      session_id: sessionId,
      provider: 'polar',
      provider_payment_id: checkout.id,
      amount_cents: AMOUNT_CENTS,
      currency: CURRENCY,
      status: 'pending',
    })
    .select('id')
    .single();

  if (error || !payment) {
    console.error('Failed to insert payment:', error);
    return NextResponse.json(
      { error: 'Failed to create payment record' },
      { status: 500 },
    );
  }

  return NextResponse.json({
    paymentId: payment.id,
    checkoutUrl: checkout.url,
  });
}
