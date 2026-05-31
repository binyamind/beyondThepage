'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

interface SessionState {
  sessionId: string | null;
  loading: boolean;
  error: string | null;
}

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({
    sessionId: null,
    loading: true,
    error: null,
  });
  const initialized = useRef(false);

  const init = useCallback(async () => {
    if (initialized.current) return;
    initialized.current = true;

    try {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      let userId: string;
      if (session?.user) {
        userId = session.user.id;
      } else {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error || !data.user) {
          throw new Error(
            error?.message ?? 'Failed to create anonymous session',
          );
        }
        userId = data.user.id;
      }

      const res = await fetch('/api/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supabaseUserId: userId }),
      });

      if (!res.ok) {
        throw new Error('Failed to create app session');
      }

      const { sessionId } = await res.json();
      setState({ sessionId, loading: false, error: null });
    } catch (err) {
      setState({
        sessionId: null,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Session initialization failed',
      });
    }
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  return state;
}
