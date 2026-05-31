import { createServiceClient } from '@/lib/supabase/server';
import AppFlow from '@/components/AppFlow';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = createServiceClient();

  const { data: universe } = await supabase
    .from('universes')
    .select('id, display_name, description')
    .eq('slug', 'harry-potter')
    .eq('is_active', true)
    .single();

  if (!universe) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg)' }}>
        <div className="text-center max-w-md">
          <h1 className="text-xl font-bold mb-3" style={{ color: '#EF4444' }}>Setup Required</h1>
          <p style={{ color: 'var(--text-dim)' }}>
            The Harry Potter universe is not configured. Please run database migrations and seed data, then reload.
          </p>
        </div>
      </div>
    );
  }

  const { data: prompts } = await supabase
    .from('pre_configured_prompts')
    .select('id, title, body')
    .eq('universe_id', universe.id)
    .eq('is_active', true)
    .order('sort_order');

  const { data: outcomes } = await supabase
    .from('universe_outcomes')
    .select('outcome_key, display_name, color_hex, description')
    .eq('universe_id', universe.id)
    .order('sort_order');

  return (
    <AppFlow
      universeId={universe.id}
      universeName={universe.display_name}
      prompts={prompts ?? []}
      outcomes={outcomes ?? []}
    />
  );
}
