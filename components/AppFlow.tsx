'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from '@/lib/hooks/useSession';
import ShareButtons from './ShareButtons';
import TopStoriesSection from './TopStoriesSection';

const LOADING_MESSAGES = [
  'The Sorting Hat is thinking',
  "Opening the Marauder's Map",
  'Brewing your story',
  'The quill is writing',
  'Almost ready',
];

const D = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
};

interface Prompt { id: string; title: string; body: string; }
interface Outcome { outcome_key: string; display_name: string; color_hex: string | null; description: string | null; }
interface GenerationResult {
  generationId: string; shareToken: string; houseKey: string | null;
  chapterTitle: string | null; storySummary: string | null; storyFull: string;
  houseName: string | null; houseColor: string | null; houseDescription: string | null;
}
type FlowStep = 'select' | 'generating' | 'result';
interface AppFlowProps {
  universeId: string; universeName: string;
  prompts: Prompt[]; outcomes: Outcome[];
  embedMode?: boolean;
}

export default function AppFlow({ universeId, universeName, prompts, outcomes, embedMode }: AppFlowProps) {
  const { sessionId, loading: sessionLoading, error: sessionError } = useSession();
  const [step, setStep] = useState<FlowStep>('select');
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [customTwist, setCustomTwist] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [creatorName, setCreatorName] = useState('');
  const [nameSaved, setNameSaved] = useState(false);
  const [nameSaving, setNameSaving] = useState(false);
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const checkoutRef = useRef<any>(null);

  useEffect(() => {
    if (step !== 'generating') return;
    const interval = setInterval(() => setLoadingMsgIdx(i => (i + 1) % LOADING_MESSAGES.length), 2800);
    return () => clearInterval(interval);
  }, [step]);

  useEffect(() => { return () => { checkoutRef.current?.close?.(); }; }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 767);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const canContinue = useCustom ? customTwist.trim().length > 0 : selectedPromptId !== null;

  const runGeneration = useCallback(
    async (paymentId: string | undefined, sid: string, promptId: string | undefined, twist: string | undefined) => {
      const genRes = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(paymentId ? { paymentId } : {}), sessionId: sid, universeId, promptId, customTwist: twist }),
      });
      if (!genRes.ok) { const d = await genRes.json(); throw new Error(d.error || 'Story generation failed'); }
      const genData = await genRes.json();
      const outcome = outcomes.find(o => o.outcome_key === genData.houseKey);
      setResult({
        generationId: genData.generationId, shareToken: genData.shareToken, houseKey: genData.houseKey,
        chapterTitle: genData.chapterTitle ?? null, storySummary: genData.storySummary, storyFull: genData.storyFull,
        houseName: outcome?.display_name ?? null, houseColor: outcome?.color_hex ?? null, houseDescription: outcome?.description ?? null,
      });
      setStep('result');
    }, [universeId, outcomes]
  );

  const handleGenerate = useCallback(async () => {
    if (!sessionId || !canContinue) return;
    setCheckoutLoading(true); setError(null);
    const capturedSessionId = sessionId;
    const capturedPromptId = useCustom ? undefined : (selectedPromptId ?? undefined);
    const capturedTwist = customTwist.trim() || undefined;
    try {
      if (process.env.NEXT_PUBLIC_BYPASS_PAYMENT === 'true') {
        setStep('generating'); setLoadingMsgIdx(0);
        await runGeneration(undefined, capturedSessionId, capturedPromptId, capturedTwist);
        setCheckoutLoading(false); return;
      }
      const res = await fetch('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: capturedSessionId }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Failed to initialize payment'); }
      const { paymentId, checkoutUrl } = await res.json();
      const { PolarEmbedCheckout } = await import('@polar-sh/checkout/embed');
      const checkout = await PolarEmbedCheckout.create(checkoutUrl, { theme: 'light' });
      checkoutRef.current = checkout;
      let succeeded = false;
      checkout.addEventListener('success', async (event: Event) => {
        event.preventDefault(); succeeded = true; setCheckoutLoading(false); setStep('generating'); setLoadingMsgIdx(0);
        try {
          const confirmRes = await fetch('/api/payments/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId }) });
          if (!confirmRes.ok) throw new Error('Payment confirmation failed');
          const { status } = await confirmRes.json();
          if (status !== 'succeeded') throw new Error('Payment was not successful');
          await runGeneration(paymentId, capturedSessionId, capturedPromptId, capturedTwist);
        } catch (err) { setError(err instanceof Error ? err.message : 'Generation failed. Your payment was processed — please contact support.'); setStep('select'); }
      });
      checkout.addEventListener('close', () => { if (!succeeded) setCheckoutLoading(false); checkoutRef.current = null; });
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); setStep('select'); setCheckoutLoading(false); }
  }, [sessionId, canContinue, useCustom, selectedPromptId, customTwist, runGeneration]);

  const handleStartOver = useCallback(() => {
    setStep('select'); setSelectedPromptId(null); setCustomTwist(''); setUseCustom(false); setResult(null); setError(null);
  }, []);

  if (sessionLoading) return (
    <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontFamily: D.body, fontSize: '14px', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>Loading…</p>
    </div>
  );

  if (sessionError) return (
    <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ textAlign: 'center', maxWidth: '360px' }}>
        <p style={{ fontFamily: D.body, color: 'var(--text-dim)', marginBottom: '20px', fontSize: '14px' }}>{sessionError}</p>
        <button onClick={() => window.location.reload()} className="btn-primary">Try Again</button>
      </div>
    </div>
  );

  const isResult = step === 'result' && !!result;

  // ── Embed mode: right panel only (used by share page) ──
  if (embedMode) {
    return (
      <div className="panel-right" style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '200px', background: 'radial-gradient(ellipse at 50% -20%, rgba(201,151,58,0.06) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

        {/* SELECT */}
        {step === 'select' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '24px 20px', minHeight: '100%', position: 'relative', zIndex: 1 }}>
            <p style={{ fontFamily: D.body, fontSize: '10px', fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>Your story starts here</p>
            {error && (
              <div style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', color: '#F87171', fontFamily: D.body, fontSize: '13px', marginBottom: '4px' }}>{error}</div>
            )}
            <div>
              {prompts.map((p, idx) => {
                const active = !useCustom && selectedPromptId === p.id;
                return (
                  <button key={p.id} onClick={() => { setSelectedPromptId(p.id); setUseCustom(false); }} className={`choice-card${active ? ' choice-card-active' : ''}`} style={{ marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <span style={{ fontFamily: D.body, fontSize: '11px', color: active ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.04em', marginTop: '1px', flexShrink: 0, transition: 'color 0.15s ease' }}>{String(idx + 1).padStart(2, '0')}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontFamily: D.body, fontSize: '14px', fontWeight: 600, color: 'var(--text)', marginBottom: '2px', lineHeight: 1.3 }}>{p.title}</p>
                        <p style={{ fontFamily: D.body, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.45 }}>{p.body}</p>
                      </div>
                      <div style={{ width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0, marginTop: '2px', border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-hover)'}`, background: active ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s ease' }}>
                        {active && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#1E1208' }} />}
                      </div>
                    </div>
                  </button>
                );
              })}
              <button onClick={() => { setUseCustom(true); setSelectedPromptId(null); }} className={`choice-card${useCustom ? ' choice-card-active' : ''}`} style={{ borderStyle: 'dashed', marginBottom: '8px', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <span style={{ fontFamily: D.body, fontSize: '11px', color: useCustom ? 'var(--accent)' : 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.04em', marginTop: '1px', flexShrink: 0, transition: 'color 0.15s ease' }}>✦</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontFamily: D.body, fontSize: '14px', fontWeight: 600, color: 'var(--text)', marginBottom: '2px', lineHeight: 1.3 }}>Write your own</p>
                    <p style={{ fontFamily: D.body, fontSize: '12px', color: 'var(--text-muted)' }}>Custom scenario in the wizarding world</p>
                  </div>
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0, marginTop: '2px', border: `1.5px solid ${useCustom ? 'var(--accent)' : 'var(--border-hover)'}`, background: useCustom ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s ease' }}>
                    {useCustom && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#1E1208' }} />}
                  </div>
                </div>
              </button>
            </div>
            {useCustom && (
              <textarea value={customTwist} onChange={e => setCustomTwist(e.target.value)} placeholder="e.g. You discover a hidden room in Hogwarts with a portal to another wizarding school…" rows={4} maxLength={500} className="field" style={{ background: 'var(--bg-card-2, #1F1A36)', color: 'var(--text)', minHeight: '100px' }} />
            )}
            {!useCustom && selectedPromptId && (
              <input type="text" value={customTwist} onChange={e => setCustomTwist(e.target.value)} placeholder="Add a twist (optional) — e.g. Set it in modern New York" maxLength={200} className="field" style={{ background: 'var(--bg-card-2, #1F1A36)', color: 'var(--text)' }} />
            )}
            <div style={{ flex: 1 }} />
            <button onClick={handleGenerate} disabled={!canContinue || checkoutLoading || !sessionId} className="btn-primary" style={{ width: '100%' }}>
              {checkoutLoading ? (
                <><svg style={{ animation: 'spin 1s linear infinite', width: 14, height: 14 }} fill="none" viewBox="0 0 24 24"><circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Preparing…</>
              ) : 'Generate My Story — $2'}
            </button>
            <p style={{ fontFamily: D.body, fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', letterSpacing: '0.03em' }}>Secure payment · Instant delivery</p>
          </div>
        )}

        {/* GENERATING */}
        {step === 'generating' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 40px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
            <div style={{ position: 'relative', width: '64px', height: '64px', marginBottom: '36px' }}>
              {[0, 1, 2].map(i => (<div key={i} style={{ position: 'absolute', inset: 0, border: `1px solid var(--accent)`, borderRadius: '50%', animation: `pulse-ring 2s ease-in-out ${i * 0.55}s infinite` }} />))}
              <div style={{ position: 'absolute', inset: '22px', background: 'var(--accent)', borderRadius: '50%', animation: 'shimmer 2s ease-in-out infinite' }} />
            </div>
            <p key={loadingMsgIdx} className="animate-fade-up" style={{ fontFamily: D.display, fontSize: '26px', fontWeight: 500, fontStyle: 'italic', letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: '8px', lineHeight: 1.2 }}>
              {LOADING_MESSAGES[loadingMsgIdx]}<span className="dot-bounce">.</span><span className="dot-bounce dot-bounce-d1">.</span><span className="dot-bounce dot-bounce-d2">.</span>
            </p>
            <p style={{ fontFamily: D.body, fontSize: '13px', color: 'var(--text-muted)' }}>Usually takes 10–20 seconds</p>
          </div>
        )}

        {/* RESULT */}
        {isResult && (
          <div className="animate-pop-in" style={{ display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
            <div style={{ background: result.houseColor ?? '#7C3AED', padding: '28px 28px 20px', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
              <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.15) 0%, transparent 55%)' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <p style={{ fontFamily: D.body, fontSize: '10px', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: '5px' }}>Your house</p>
                <h2 style={{ fontFamily: D.display, fontSize: 'clamp(32px, 4vw, 52px)', fontWeight: 700, fontStyle: 'italic', letterSpacing: '-0.02em', color: 'white', lineHeight: 0.95, textShadow: '0 2px 20px rgba(0,0,0,0.2)', margin: 0 }}>{result.houseName ?? 'Your House'}</h2>
              </div>
            </div>
            <div style={{ padding: '20px 28px 32px', display: 'flex', flexDirection: 'column', background: 'var(--bg-parchment)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-parchment)', paddingBottom: '14px', marginBottom: '18px', gap: '10px', flexWrap: 'wrap' }}>
                <p style={{ fontFamily: D.body, fontSize: '11px', fontWeight: 500, color: 'var(--ink-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Share</p>
                <ShareButtons shareUrl={`${process.env.NEXT_PUBLIC_APP_URL}/share/${result.shareToken}`} summary={result.storySummary} houseName={result.houseName} generationId={result.generationId} variant="light" />
              </div>
              {result.storySummary && (
                <blockquote style={{ borderLeft: `2px solid ${result.houseColor ?? 'var(--accent)'}`, paddingLeft: '16px', marginBottom: '20px', marginLeft: 0, marginRight: 0 }}>
                  <p style={{ fontFamily: D.display, fontSize: '16px', lineHeight: 1.65, color: 'var(--ink-dim)', fontStyle: 'italic', fontWeight: 400 }}>&ldquo;{result.storySummary}&rdquo;</p>
                </blockquote>
              )}
              {result.chapterTitle && (
                <h2 style={{ fontFamily: D.display, fontSize: '22px', fontWeight: 600, fontStyle: 'italic', color: 'var(--ink)', marginBottom: '18px', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                  {result.chapterTitle}
                </h2>
              )}
              {result.storyFull?.split('\n\n').map((paragraph, i) => (
                <p key={i} style={{ fontFamily: D.display, fontSize: '17px', lineHeight: 1.9, color: 'var(--ink)', marginBottom: '18px', letterSpacing: '0.008em' }}>{paragraph}</p>
              ))}
            </div>
            <div style={{ padding: '20px 28px 32px', background: 'var(--bg)' }}>
              <button onClick={handleStartOver} className="btn-ghost" style={{ width: '100%' }}>Try Again — $2</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app-shell">

      {/* ── Header ── */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontFamily: D.display, fontWeight: 600, fontSize: '22px', fontStyle: 'italic', letterSpacing: '-0.01em', color: 'var(--text)' }}>
            Beyond the Page
          </span>
          <span style={{ width: '1px', height: '18px', background: 'var(--border)', display: 'inline-block' }} />
          <span className="pill">
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', flexShrink: 0 }} />
            {universeName}
          </span>
        </div>
        <a
          href="/top"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            borderRadius: '8px',
            background: 'rgba(225,29,72,0.1)',
            border: '1px solid rgba(225,29,72,0.2)',
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            fontSize: '13px',
            fontWeight: 500,
            color: '#E11D48',
            fontFamily: D.body,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#E11D48" stroke="#E11D48" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          Top Stories
        </a>
      </header>

      {/* ── Body ── */}
      <div className={`app-body${isResult ? ' result-active' : ''}`}>

        {/* ══════════════════════════════════════════
            LEFT PANEL — story / parchment
        ══════════════════════════════════════════ */}
        <div
          className={`panel-left${isResult ? ' result-active' : step === 'select' ? ' panel-left--select' : ' panel-left--generating'}`}
          style={isMobile && isResult ? { height: '62dvh', maxHeight: '62dvh', overflowY: 'auto', flexShrink: 0 } : undefined}
        >

          {/* ── SELECT: empty-state placeholder ── */}
          {step === 'select' && !checkoutLoading && (
            <div
              className="animate-fade-up"
              style={{
                flex: isMobile ? '0 0 auto' : 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: isMobile ? '28px 24px 24px' : '48px 44px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Faint decorative letter watermark — desktop only */}
              {!isMobile && (
                <span style={{
                  position: 'absolute',
                  fontFamily: D.display,
                  fontSize: '280px',
                  fontWeight: 700,
                  color: 'rgba(30,18,8,0.10)',
                  lineHeight: 1,
                  pointerEvents: 'none',
                  userSelect: 'none',
                  letterSpacing: '-0.05em',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                }}>
                  B
                </span>
              )}

              <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: '300px' }}>
                {/* Ornamental SVG flourish — smaller on mobile */}
                <svg width={isMobile ? '36' : '48'} height={isMobile ? '24' : '32'} viewBox="0 0 48 32" fill="none" style={{ marginBottom: isMobile ? '14px' : '24px', opacity: 0.3 }}>
                  <path d="M24 2 C16 2 4 8 4 16 C4 24 16 30 24 30 C32 30 44 24 44 16 C44 8 32 2 24 2Z" stroke="var(--ink)" strokeWidth="0.75" fill="none"/>
                  <path d="M8 16 L40 16" stroke="var(--ink)" strokeWidth="0.75"/>
                  <path d="M24 2 L24 30" stroke="var(--ink)" strokeWidth="0.75"/>
                  <circle cx="24" cy="16" r="3" fill="var(--ink)" opacity="0.4"/>
                  <circle cx="4" cy="16" r="1.5" fill="var(--ink)" opacity="0.3"/>
                  <circle cx="44" cy="16" r="1.5" fill="var(--ink)" opacity="0.3"/>
                </svg>

                <h2 style={{
                  fontFamily: D.display,
                  fontSize: isMobile ? '22px' : '26px',
                  fontWeight: 600,
                  fontStyle: 'italic',
                  color: 'var(--ink)',
                  marginBottom: isMobile ? '6px' : '10px',
                  letterSpacing: '-0.01em',
                  lineHeight: 1.2,
                }}>
                  Your story awaits
                </h2>
                <p style={{
                  fontFamily: D.body,
                  fontSize: isMobile ? '12px' : '13px',
                  color: 'var(--ink-muted)',
                  lineHeight: 1.65,
                }}>
                  {isMobile
                    ? 'Choose a scenario below to begin your wizarding adventure.'
                    : 'Choose a scenario from the right, then your personalised wizarding adventure will appear here.'}
                </p>

                {/* House colour dots */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '7px', marginTop: isMobile ? '16px' : '28px' }}>
                  {outcomes.map(o => (
                    <div
                      key={o.outcome_key}
                      title={o.display_name}
                      style={{
                        width: '8px', height: '8px', borderRadius: '50%',
                        background: o.color_hex ?? 'var(--border)',
                        opacity: 0.6,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Footer note — desktop only */}
              {!isMobile && (
                <p style={{
                  position: 'absolute', bottom: '14px',
                  fontFamily: D.body, fontSize: '10px',
                  color: 'var(--ink-muted)', textAlign: 'center', opacity: 0.6,
                }}>
                  Beyond the Page · Not affiliated with Warner Bros. or J.K. Rowling
                </p>
              )}
            </div>
          )}

          {/* ── CHECKOUT LOADING ── */}
          {step === 'select' && checkoutLoading && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '48px 40px' }}>
              <div className="pay-banner animate-pop-in">
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <p style={{
                    fontFamily: D.body, fontSize: '10px', fontWeight: 500,
                    letterSpacing: '0.14em', textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.4)', marginBottom: '14px',
                  }}>
                    Secure checkout
                  </p>
                  <p style={{
                    fontFamily: D.display, fontSize: '56px', fontWeight: 700,
                    fontStyle: 'italic', letterSpacing: '-0.03em',
                    color: 'var(--accent)', lineHeight: 1, marginBottom: '10px',
                  }}>
                    $2.00
                  </p>
                  <p style={{
                    fontFamily: D.body, fontSize: '14px',
                    color: 'rgba(255,255,255,0.55)', marginBottom: '28px', lineHeight: 1.6,
                  }}>
                    Personalised Harry Potter story<br />+ house assignment
                  </p>
                  <p style={{ fontFamily: D.body, fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>
                    Preparing payment window…
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── GENERATING: loading ── */}
          {step === 'generating' && (
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              padding: '48px 40px', textAlign: 'center',
            }}>
              {/* Pulsing rings */}
              <div style={{ position: 'relative', width: '64px', height: '64px', marginBottom: '36px' }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    position: 'absolute', inset: 0,
                    border: `1px solid var(--accent)`,
                    borderRadius: '50%',
                    animation: `pulse-ring 2s ease-in-out ${i * 0.55}s infinite`,
                  }} />
                ))}
                <div style={{
                  position: 'absolute', inset: '22px',
                  background: 'var(--accent)',
                  borderRadius: '50%',
                  animation: 'shimmer 2s ease-in-out infinite',
                }} />
              </div>

              <p
                key={loadingMsgIdx}
                className="animate-fade-up"
                style={{
                  fontFamily: D.display,
                  fontSize: '26px',
                  fontWeight: 500,
                  fontStyle: 'italic',
                  letterSpacing: '-0.01em',
                  color: 'var(--ink)',
                  marginBottom: '8px',
                  lineHeight: 1.2,
                }}
              >
                {LOADING_MESSAGES[loadingMsgIdx]}
                <span className="dot-bounce">.</span>
                <span className="dot-bounce dot-bounce-d1">.</span>
                <span className="dot-bounce dot-bounce-d2">.</span>
              </p>
              <p style={{ fontFamily: D.body, fontSize: '13px', color: 'var(--ink-muted)' }}>
                Usually takes 10–20 seconds
              </p>
            </div>
          )}

          {/* ── RESULT: house + story ── */}
          {isResult && (
            <div className="animate-pop-in" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>

              {/* House colour banner */}
              <div style={{
                background: result.houseColor ?? '#7C3AED',
                padding: '48px 40px 40px',
                position: 'relative',
                overflow: 'hidden',
                flexShrink: 0,
              }}>
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.15) 0%, transparent 55%)',
                }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.18) 100%)' }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <p style={{
                    fontFamily: D.body, fontSize: '10px',
                    letterSpacing: '0.16em', textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.5)', marginBottom: '8px',
                  }}>
                    You&apos;ve been sorted into
                  </p>
                  <h2 style={{
                    fontFamily: D.display,
                    fontSize: 'clamp(44px, 6vw, 72px)',
                    fontWeight: 700,
                    fontStyle: 'italic',
                    letterSpacing: '-0.02em',
                    color: 'white',
                    lineHeight: 0.95,
                    marginBottom: '0',
                    textShadow: '0 2px 20px rgba(0,0,0,0.2)',
                  }}>
                    {result.houseName ?? 'Your House'}
                  </h2>
                  {result.houseDescription && (
                    <p style={{
                      fontFamily: D.body, fontSize: '13px',
                      color: 'rgba(255,255,255,0.65)', marginTop: '10px', lineHeight: 1.6,
                    }}>
                      {result.houseDescription}
                    </p>
                  )}
                </div>
              </div>

              {/* Story body */}
              <div style={{ padding: '28px 36px 44px', display: 'flex', flexDirection: 'column' }}>

                {/* Creator name input */}
                {!nameSaved && (
                  <div style={{
                    background: 'rgba(201,151,58,0.08)',
                    border: '1px solid rgba(201,151,58,0.2)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '16px',
                    marginBottom: '20px',
                  }}>
                    <p style={{
                      fontFamily: D.body, fontSize: '12px',
                      color: 'var(--ink-dim)', marginBottom: '10px',
                    }}>
                      Add your name to appear on the leaderboard
                    </p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={creatorName}
                        onChange={(e) => setCreatorName(e.target.value)}
                        placeholder="Your name or nickname"
                        maxLength={50}
                        style={{
                          flex: 1,
                          padding: '10px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-parchment)',
                          background: 'white',
                          fontFamily: D.body,
                          fontSize: '14px',
                          color: 'var(--ink)',
                          outline: 'none',
                        }}
                      />
                      <button
                        onClick={async () => {
                          if (!creatorName.trim() || !sessionId || !result) return;
                          setNameSaving(true);
                          try {
                            const res = await fetch('/api/stories/set-name', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                generationId: result.generationId,
                                sessionId,
                                creatorName: creatorName.trim(),
                              }),
                            });
                            if (res.ok) setNameSaved(true);
                          } catch { /* ignore */ }
                          setNameSaving(false);
                        }}
                        disabled={!creatorName.trim() || nameSaving}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '6px',
                          border: 'none',
                          background: 'var(--accent)',
                          color: '#1E1208',
                          fontFamily: D.body,
                          fontSize: '13px',
                          fontWeight: 500,
                          cursor: creatorName.trim() && !nameSaving ? 'pointer' : 'not-allowed',
                          opacity: creatorName.trim() && !nameSaving ? 1 : 0.5,
                        }}
                      >
                        {nameSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                )}

                {nameSaved && (
                  <div style={{
                    background: 'rgba(34,197,94,0.1)',
                    border: '1px solid rgba(34,197,94,0.3)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px 16px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                    <p style={{ fontFamily: D.body, fontSize: '13px', color: '#166534' }}>
                      Saved as <strong>{creatorName}</strong>
                    </p>
                  </div>
                )}

                {/* Share strip */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border-parchment)',
                  paddingBottom: '18px', marginBottom: '26px',
                  gap: '12px', flexWrap: 'wrap',
                }}>
                  <p style={{
                    fontFamily: D.body, fontSize: '11px',
                    fontWeight: 500, color: 'var(--ink-muted)',
                    letterSpacing: '0.08em', textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}>
                    Share your result
                  </p>
                  <ShareButtons
                    shareUrl={`${process.env.NEXT_PUBLIC_APP_URL}/share/${result.shareToken}`}
                    summary={result.storySummary}
                    houseName={result.houseName}
                    generationId={result.generationId}
                    variant="light"
                  />
                </div>

                {/* Summary quote */}
                {result.storySummary && (
                  <blockquote style={{
                    borderLeft: `2px solid ${result.houseColor ?? 'var(--accent)'}`,
                    paddingLeft: '18px',
                    marginBottom: '32px',
                    marginLeft: 0,
                    marginRight: 0,
                  }}>
                    <p style={{
                      fontFamily: D.display,
                      fontSize: '18px',
                      lineHeight: 1.65,
                      color: 'var(--ink-dim)',
                      fontStyle: 'italic',
                      fontWeight: 400,
                    }}>
                      &ldquo;{result.storySummary}&rdquo;
                    </p>
                  </blockquote>
                )}

                {/* Chapter title */}
                {result.chapterTitle && (
                  <h2 style={{
                    fontFamily: D.display,
                    fontSize: 'clamp(24px, 5vw, 34px)',
                    fontWeight: 600,
                    fontStyle: 'italic',
                    color: 'var(--ink)',
                    marginBottom: '28px',
                    letterSpacing: '-0.01em',
                    lineHeight: 1.2,
                  }}>
                    {result.chapterTitle}
                  </h2>
                )}

                {/* Story paragraphs */}
                {result.storyFull?.split('\n\n').map((paragraph, i) => (
                  <p key={i} style={{
                    fontFamily: D.display,
                    fontSize: 'clamp(15px, 4vw, 18px)',
                    lineHeight: 1.95,
                    color: 'var(--ink)',
                    marginBottom: '22px',
                    letterSpacing: '0.008em',
                    ...(i === 0 ? {
                      /* subtle drop-cap effect for first paragraph */
                    } : {}),
                  }}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════
            RIGHT PANEL — scenario selector
        ══════════════════════════════════════════ */}
        <div className={`panel-right${isResult ? ' result-active' : step === 'select' ? ' panel-right--select' : ' panel-right--generating'}`}>
          {/* Subtle radial glow from top */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '200px',
            background: 'radial-gradient(ellipse at 50% -20%, rgba(201,151,58,0.06) 0%, transparent 70%)',
            pointerEvents: 'none',
            zIndex: 0,
          }} />

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '24px 20px',
            minHeight: '100%',
            position: 'relative',
            zIndex: 1,
          }}>

            {/* Section label */}
            <p style={{
              fontFamily: D.body,
              fontSize: '10px',
              fontWeight: 500,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              marginBottom: '8px',
            }}>
              Choose your scenario
            </p>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(220,38,38,0.08)',
                border: '1px solid rgba(220,38,38,0.25)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px 16px',
                color: '#F87171',
                fontFamily: D.body,
                fontSize: '13px',
                marginBottom: '4px',
              }}>
                {error}
              </div>
            )}

            {/* Prompt cards */}
            <div>
              {prompts.map((p, idx) => {
                const active = !useCustom && selectedPromptId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => { setSelectedPromptId(p.id); setUseCustom(false); }}
                    className={`choice-card${active ? ' choice-card-active' : ''}`}
                    style={{ marginBottom: '8px' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      {/* Number */}
                      <span style={{
                        fontFamily: D.body,
                        fontSize: '11px',
                        color: active ? 'var(--accent)' : 'var(--text-muted)',
                        fontWeight: 500,
                        letterSpacing: '0.04em',
                        marginTop: '1px',
                        flexShrink: 0,
                        transition: 'color 0.15s ease',
                      }}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          fontFamily: D.body,
                          fontSize: '14px',
                          fontWeight: 600,
                          color: 'var(--text)',
                          marginBottom: '2px',
                          lineHeight: 1.3,
                        }}>
                          {p.title}
                        </p>
                        <p style={{
                          fontFamily: D.body,
                          fontSize: '12px',
                          color: 'var(--text-muted)',
                          lineHeight: 1.45,
                        }}>
                          {p.body}
                        </p>
                      </div>
                      {/* Radio dot */}
                      <div style={{
                        width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0, marginTop: '2px',
                        border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-hover)'}`,
                        background: active ? 'var(--accent)' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.15s ease',
                      }}>
                        {active && (
                          <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#1E1208' }} />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Write your own */}
              <button
                onClick={() => { setUseCustom(true); setSelectedPromptId(null); }}
                className={`choice-card${useCustom ? ' choice-card-active' : ''}`}
                style={{ borderStyle: 'dashed', marginBottom: '8px', width: '100%' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <span style={{
                    fontFamily: D.body, fontSize: '11px',
                    color: useCustom ? 'var(--accent)' : 'var(--text-muted)',
                    fontWeight: 500, letterSpacing: '0.04em', marginTop: '1px', flexShrink: 0,
                    transition: 'color 0.15s ease',
                  }}>
                    ✦
                  </span>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      fontFamily: D.body, fontSize: '14px', fontWeight: 600,
                      color: 'var(--text)', marginBottom: '2px', lineHeight: 1.3,
                    }}>
                      Write your own
                    </p>
                    <p style={{ fontFamily: D.body, fontSize: '12px', color: 'var(--text-muted)' }}>
                      Custom scenario in the wizarding world
                    </p>
                  </div>
                  <div style={{
                    width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0, marginTop: '2px',
                    border: `1.5px solid ${useCustom ? 'var(--accent)' : 'var(--border-hover)'}`,
                    background: useCustom ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}>
                    {useCustom && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#1E1208' }} />}
                  </div>
                </div>
              </button>
            </div>

            {/* Custom textarea */}
            {useCustom && !isResult && (
              <textarea
                value={customTwist}
                onChange={e => setCustomTwist(e.target.value)}
                placeholder="e.g. You discover a hidden room in Hogwarts with a portal to another wizarding school…"
                rows={4}
                maxLength={500}
                className="field"
                style={{ background: 'var(--bg-card-2, #1F1A36)', color: 'var(--text)', minHeight: '100px' }}
              />
            )}

            {/* Optional twist */}
            {!useCustom && selectedPromptId && !isResult && (
              <input
                type="text"
                value={customTwist}
                onChange={e => setCustomTwist(e.target.value)}
                placeholder="Add a twist (optional) — e.g. Set it in modern New York"
                maxLength={200}
                className="field"
                style={{ background: 'var(--bg-card-2, #1F1A36)', color: 'var(--text)' }}
              />
            )}

            <div style={{ flex: 1 }} />

            {/* CTA */}
            {!isResult ? (
              <>
                <button
                  onClick={handleGenerate}
                  disabled={!canContinue || checkoutLoading || !sessionId}
                  className="btn-primary"
                  style={{ width: '100%' }}
                >
                  {checkoutLoading ? (
                    <>
                      <svg style={{ animation: 'spin 1s linear infinite', width: 14, height: 14 }} fill="none" viewBox="0 0 24 24">
                        <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Preparing…
                    </>
                  ) : 'Generate My Story — $2'}
                </button>
                <p style={{
                  fontFamily: D.body, fontSize: '11px',
                  color: 'var(--text-muted)', textAlign: 'center',
                  letterSpacing: '0.03em',
                }}>
                  Secure payment · Instant delivery
                </p>

                {/* Top stories section */}
                <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '8px' }}>
                  <TopStoriesSection />
                </div>
              </>
            ) : (
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '18px 20px',
                textAlign: 'center',
              }}>
                <p style={{
                  fontFamily: D.display,
                  fontSize: '18px',
                  fontWeight: 600,
                  fontStyle: 'italic',
                  color: 'var(--text)',
                  marginBottom: '4px',
                }}>
                  Want a different story?
                </p>
                <p style={{
                  fontFamily: D.body,
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  marginBottom: '16px',
                  lineHeight: 1.5,
                }}>
                  Try another scenario and see if your house changes.
                </p>
                <button onClick={handleStartOver} className="btn-ghost" style={{ width: '100%' }}>
                  Try Again — $2
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
