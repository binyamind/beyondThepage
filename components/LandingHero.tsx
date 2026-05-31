interface HousePreview {
  display_name: string;
  color_hex: string | null;
  description: string | null;
}

interface LandingHeroProps {
  houses: HousePreview[];
}

const D = {
  display: 'var(--font-display), system-ui, sans-serif',
  body: 'var(--font-body), system-ui, sans-serif',
};

export default function LandingHero({ houses }: LandingHeroProps) {
  return (
    <section
      className="flex flex-col items-center justify-center px-5 relative overflow-hidden"
      style={{
        minHeight: '100dvh',
        paddingTop: 'max(32px, env(safe-area-inset-top))',
        paddingBottom: 'max(32px, env(safe-area-inset-bottom))',
        background: 'radial-gradient(ellipse 100% 70% at 50% 0%, rgba(138,100,255,0.12) 0%, transparent 60%)',
      }}
    >
      {/* Decorative floating house cards — desktop only */}
      <div
        className="absolute hidden lg:block pointer-events-none"
        style={{
          right: '3%', top: '38%', transform: 'translateY(-50%) rotate(5deg)',
          width: '148px', background: 'linear-gradient(135deg, #740001, #9B2020)',
          borderRadius: '14px', padding: '16px 14px',
          boxShadow: '0 20px 48px rgba(0,0,0,0.5)', opacity: 0.7,
        }}
      >
        <p style={{ fontFamily: D.body, fontSize: '9px', color: 'rgba(255,255,255,0.5)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '5px' }}>Sorted into</p>
        <p style={{ fontFamily: D.display, fontSize: '20px', fontWeight: 800, color: 'white', lineHeight: 1 }}>Gryffindor</p>
      </div>
      <div
        className="absolute hidden lg:block pointer-events-none"
        style={{
          left: '3%', top: '42%', transform: 'translateY(-50%) rotate(-4deg)',
          width: '138px', background: 'linear-gradient(135deg, #0E1A40, #1E3070)',
          borderRadius: '14px', padding: '14px 13px',
          boxShadow: '0 20px 48px rgba(0,0,0,0.5)', opacity: 0.6,
        }}
      >
        <p style={{ fontFamily: D.body, fontSize: '9px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '4px' }}>Sorted into</p>
        <p style={{ fontFamily: D.display, fontSize: '18px', fontWeight: 800, color: 'white', lineHeight: 1 }}>Ravenclaw</p>
      </div>

      {/* All content — single column, fits one screen */}
      <div className="relative z-10 text-center w-full max-w-lg mx-auto flex flex-col gap-4">

        {/* Pill */}
        <div className="animate-fade-up">
          <span className="pill">
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFD700', display: 'inline-block', flexShrink: 0 }} />
            Harry Potter Universe
          </span>
        </div>

        {/* Headline */}
        <h1
          className="animate-fade-up-d1"
          style={{
            fontFamily: D.display,
            fontSize: 'clamp(40px, 11vw, 76px)',
            fontWeight: 800,
            letterSpacing: '-0.04em',
            lineHeight: 0.95,
            color: 'var(--text)',
            margin: 0,
          }}
        >
          Which house
          <br />
          <span style={{ color: 'var(--text-muted)' }}>are you?</span>
        </h1>

        {/* Subtitle */}
        <p
          className="animate-fade-up-d2"
          style={{
            fontFamily: D.body,
            fontSize: 'clamp(14px, 2.2vw, 16px)',
            color: 'var(--text-dim)',
            lineHeight: 1.55,
            margin: 0,
          }}
        >
          Pick a scenario, pay $2, get your AI story &amp; house. Share it instantly.
        </p>

        {/* CTA */}
        <div className="animate-fade-up-d3">
          <a href="#adventure" className="btn-primary" style={{ width: '100%', maxWidth: '320px', margin: '0 auto' }}>
            Find Out Now — $2
          </a>
        </div>

        {/* Trust chips */}
        <div
          className="animate-fade-up-d4 flex items-center justify-center gap-4 flex-wrap"
          style={{ fontFamily: D.body, fontSize: '12px', color: 'var(--text-muted)' }}
        >
          <span>⚡ 6 adventures</span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>✨ AI-powered</span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>🔗 Shareable</span>
        </div>

        {/* How it works — 3 inline chips */}
        <div
          className="animate-fade-up-d4 grid grid-cols-3 gap-2"
          style={{ marginTop: '4px' }}
        >
          {[
            { icon: '🎯', title: 'Pick', body: 'Choose an adventure' },
            { icon: '💳', title: 'Pay $2', body: 'Get your story' },
            { icon: '🔗', title: 'Share', body: 'Post everywhere' },
          ].map((s, i) => (
            <div
              key={i}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px 8px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '18px', marginBottom: '4px' }}>{s.icon}</div>
              <p style={{ fontFamily: D.display, fontSize: '13px', fontWeight: 700, color: 'var(--text)', marginBottom: '1px' }}>{s.title}</p>
              <p style={{ fontFamily: D.body, fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.3 }}>{s.body}</p>
            </div>
          ))}
        </div>

        {/* Houses — 4 mini cards */}
        {houses.length > 0 && (
          <div className="grid grid-cols-4 gap-2" style={{ marginTop: '2px' }}>
            {houses.map((house) => (
              <div
                key={house.display_name}
                style={{
                  background: `${house.color_hex}14`,
                  border: `1px solid ${house.color_hex}35`,
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 6px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '7px', height: '7px', borderRadius: '50%',
                    background: house.color_hex ?? '#FFD700',
                    margin: '0 auto 5px',
                  }}
                />
                <p style={{ fontFamily: D.display, fontSize: '11px', fontWeight: 700, color: house.color_hex ?? 'var(--text)', lineHeight: 1.2 }}>
                  {house.display_name}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
