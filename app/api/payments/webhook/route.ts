import { Webhooks } from '@polar-sh/nextjs';
import { createServiceClient } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/types';

export const POST = Webhooks({
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET ?? '',
  onPayload: async (payload) => {
    const supabase = createServiceClient();

    if (
      payload.type === 'checkout.updated' &&
      payload.data &&
      typeof payload.data === 'object' &&
      'id' in payload.data &&
      'status' in payload.data
    ) {
      const { id, status } = payload.data as { id: string; status: string };

      if (status === 'succeeded') {
        const { error } = await supabase
          .from('payments')
          .update({
            status: 'succeeded' as const,
            provider_metadata: payload.data as unknown as Json,
          })
          .eq('provider_payment_id', id);

        if (error) {
          console.error('Failed to update payment to succeeded:', error);
        }
      } else if (status === 'failed') {
        const { error } = await supabase
          .from('payments')
          .update({
            status: 'failed' as const,
            provider_metadata: payload.data as unknown as Json,
          })
          .eq('provider_payment_id', id);

        if (error) {
          console.error('Failed to update payment to failed:', error);
        }
      }
    }
  },
});
