import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getPolar } from '@/lib/polar';
import type { Json } from '@/lib/supabase/types';

export async function POST(request: NextRequest) {
  const supabase = createServiceClient();

  let body: { paymentId: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  const { paymentId } = body;
  if (!paymentId) {
    return NextResponse.json(
      { error: 'paymentId is required' },
      { status: 400 },
    );
  }

  const { data: payment } = await supabase
    .from('payments')
    .select('id, provider_payment_id, status')
    .eq('id', paymentId)
    .single();

  if (!payment) {
    return NextResponse.json(
      { error: 'Payment not found' },
      { status: 404 },
    );
  }

  if (payment.status === 'succeeded') {
    return NextResponse.json({ status: 'succeeded' });
  }

  const polar = getPolar();
  const checkout = await polar.checkouts.get({
    id: payment.provider_payment_id,
  });

  if (checkout.status === 'succeeded') {
    await supabase
      .from('payments')
      .update({
        status: 'succeeded' as const,
        provider_metadata: checkout as unknown as Json,
      })
      .eq('id', paymentId);

    return NextResponse.json({ status: 'succeeded' });
  }

  return NextResponse.json({ status: checkout.status });
}
