import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ShareButtons from '@/components/ShareButtons'
import LikeButton from '@/components/LikeButton'
import AppFlow from '@/components/AppFlow'

interface PageProps {
  params: Promise<{ token: string }>
  searchParams: Promise<{ utm_source?: string; utm_medium?: string }>
}

const D = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
}

async function recordShareClick(
  generationId: string,
  searchParams: { utm_source?: string; utm_medium?: string }
) {
  try {
    const supabase = createServiceClient()
    const rawSource = searchParams.utm_source ?? ''
    let platform: string | undefined
    if (/twitter|x\.com/i.test(rawSource)) platform = 'twitter'
    else if (/facebook/i.test(rawSource)) platform = 'facebook'
    else if (/whatsapp/i.test(rawSource)) platform = 'whatsapp'
    else if (/instagram/i.test(rawSource)) platform = 'instagram'
    else if (rawSource) platform = 'other'
    await supabase.from('share_clicks').insert({
      generation_id: generationId, platform: platform ?? null,
      user_agent: null, referrer: null,
      landing_utm_source: searchParams.utm_source ?? null,
      landing_utm_medium: searchParams.utm_medium ?? null,
    })
  } catch { /* non-critical */ }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('generations')
    .select('story_summary, outcome_id, universe_outcomes(display_name, color_hex)')
    .eq('share_token', token).eq('status', 'completed').single()
  if (!data) return { title: 'Story Not Found | Beyond the Page' }
  const house = Array.isArray(data.universe_outcomes) ? data.universe_outcomes[0] : data.universe_outcomes
  const title = house ? `I got sorted into ${house.display_name}! | Beyond the Page` : 'My Harry Potter Story | Beyond the Page'
  return {
    title,
    description: data.story_summary ?? 'Read my AI-generated Harry Potter story continuation.',
    openGraph: { title, description: data.story_summary ?? undefined, type: 'article' },
    twitter: { card: 'summary', title, description: data.story_summary ?? undefined },
  }
}

export default async function SharePage({ params, searchParams }: PageProps) {
  const { token } = await params
  const resolvedSearchParams = await searchParams
  const supabase = createServiceClient()

  const { data: generation } = await supabase
    .from('generations')
    .select(`id, chapter_title, story_full, story_summary, like_count, creator_name, created_at, universe_outcomes(display_name, description, color_hex), universes(display_name)`)
    .eq('share_token', token).eq('status', 'completed').single()

  if (!generation) notFound()

  void recordShareClick(generation.id, resolvedSearchParams)

  const house = Array.isArray(generation.universe_outcomes)
    ? generation.universe_outcomes[0]
    : generation.universe_outcomes

  const houseColor = house?.color_hex ?? '#262626'

  // Fetch app data for the interactive right panel
  const { data: universe } = await supabase
    .from('universes')
    .select('id, display_name')
    .eq('slug', 'harry-potter')
    .eq('is_active', true)
    .single()

  const { data: prompts } = universe ? await supabase
    .from('pre_configured_prompts')
    .select('id, title, body')
    .eq('universe_id', universe.id)
    .eq('is_active', true)
    .order('sort_order') : { data: null }

  const { data: outcomes } = universe ? await supabase
    .from('universe_outcomes')
    .select('outcome_key, display_name, color_hex, description')
    .eq('universe_id', universe.id)
    .order('sort_order') : { data: null }

  return (
    <div className="app-shell">

      {/* ── Header ── */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <span style={{ fontFamily: D.display, fontWeight: 600, fontSize: '22px', fontStyle: 'italic', letterSpacing: '-0.01em', color: 'var(--text)' }}>
              Beyond the Page
            </span>
          </Link>
          <span style={{ width: '1px', height: '18px', background: 'var(--border)', display: 'inline-block' }} />
          <span className="pill">
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', flexShrink: 0 }} />
            Harry Potter
          </span>
        </div>
        <Link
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
        </Link>
      </header>

      {/* ── Body ── */}
      <div className="app-body">

        {/* ── Left panel — shared story ── */}
        <div className="panel-left panel-left--share">

          {/* House hero */}
          <div style={{
            background: houseColor,
            padding: '48px 40px 40px',
            position: 'relative',
            overflow: 'hidden',
            flexShrink: 0,
          }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.15) 0%, transparent 55%)' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.18) 100%)' }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <p style={{ fontFamily: D.body, fontSize: '10px', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>
                Sorted into
              </p>
              <h1 style={{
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
                {house?.display_name ?? 'Your House'}
              </h1>
              {house?.description && (
                <p style={{ fontFamily: D.body, fontSize: '13px', color: 'rgba(255,255,255,0.65)', marginTop: '10px', lineHeight: 1.6 }}>
                  {house.description}
                </p>
              )}
              {generation.creator_name && (
                <p style={{ fontFamily: D.body, fontSize: '12px', color: 'rgba(255,255,255,0.5)', marginTop: '14px' }}>
                  Story by <span style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>{generation.creator_name}</span>
                </p>
              )}
            </div>
          </div>

          {/* Story body */}
          <div style={{ padding: '28px 36px 44px', display: 'flex', flexDirection: 'column' }}>

            {/* Share & Like strip */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              borderBottom: '1px solid var(--border-parchment)',
              paddingBottom: '18px', marginBottom: '26px',
              gap: '12px', flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <LikeButton
                  generationId={generation.id}
                  initialLikeCount={generation.like_count}
                  variant="light"
                />
                <div style={{ width: '1px', height: '20px', background: 'var(--border-parchment)' }} />
                <p style={{ fontFamily: D.body, fontSize: '11px', fontWeight: 500, color: 'var(--ink-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                  Share
                </p>
              </div>
              <ShareButtons
                shareUrl={`${process.env.NEXT_PUBLIC_APP_URL}/share/${token}`}
                summary={generation.story_summary}
                houseName={house?.display_name ?? null}
                generationId={generation.id}
                variant="light"
              />
            </div>

            {/* Summary quote */}
            {generation.story_summary && (
              <blockquote style={{ borderLeft: `2px solid ${houseColor}`, paddingLeft: '18px', marginBottom: '32px', marginLeft: 0, marginRight: 0 }}>
                <p style={{ fontFamily: D.display, fontSize: '18px', lineHeight: 1.65, color: 'var(--ink-dim)', fontStyle: 'italic', fontWeight: 400 }}>
                  &ldquo;{generation.story_summary}&rdquo;
                </p>
              </blockquote>
            )}

            {/* Chapter title */}
            {generation.chapter_title && (
              <h2 style={{
                fontFamily: D.display,
                fontSize: 'clamp(22px, 5vw, 32px)',
                fontWeight: 600,
                fontStyle: 'italic',
                color: 'var(--ink)',
                marginBottom: '24px',
                letterSpacing: '-0.01em',
                lineHeight: 1.2,
              }}>
                {generation.chapter_title}
              </h2>
            )}

            {/* Story paragraphs */}
            {generation.story_full?.split('\n\n').map((paragraph, i) => (
              <p key={i} style={{ fontFamily: D.display, fontSize: 'clamp(15px, 4vw, 18px)', lineHeight: 1.95, color: 'var(--ink)', marginBottom: '22px', letterSpacing: '0.008em' }}>
                {paragraph}
              </p>
            ))}

            <p style={{ fontFamily: D.body, fontSize: '11px', color: 'var(--ink-muted)', letterSpacing: '0.03em', marginTop: '8px' }}>
              Beyond the Page · Not affiliated with Warner Bros. or J.K. Rowling
            </p>
          </div>
        </div>

        {/* ── Right panel — interactive story generator ── */}
        {universe ? (
          <AppFlow
            embedMode
            universeId={universe.id}
            universeName={universe.display_name}
            prompts={prompts ?? []}
            outcomes={outcomes ?? []}
          />
        ) : (
          <div className="panel-right" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
            <p style={{ fontFamily: D.body, color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center' }}>
              Story generator unavailable.
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
