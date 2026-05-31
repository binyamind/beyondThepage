import { createServiceClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import Link from 'next/link'
import TopStoryCard from '@/components/TopStoryCard'

export const metadata: Metadata = {
  title: 'Top Stories | Beyond the Page',
  description: 'The most loved Harry Potter stories created by our community.',
}

// Rendered at request time — depends on runtime env + live data, not buildable statically.
export const dynamic = 'force-dynamic'

const D = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
}

export default async function TopStoriesPage() {
  const supabase = createServiceClient()

  const { data: stories } = await supabase
    .from('generations')
    .select(`
      id,
      share_token,
      chapter_title,
      story_summary,
      like_count,
      creator_name,
      created_at,
      universe_outcomes(display_name, color_hex)
    `)
    .eq('status', 'completed')
    .gt('like_count', 0)
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(20)

  const formattedStories = (stories ?? []).map((story) => {
    const outcome = Array.isArray(story.universe_outcomes)
      ? story.universe_outcomes[0]
      : story.universe_outcomes

    return {
      id: story.id,
      shareToken: story.share_token,
      chapterTitle: story.chapter_title,
      summary: story.story_summary,
      likeCount: story.like_count,
      creatorName: story.creator_name,
      createdAt: story.created_at,
      houseName: outcome?.display_name ?? null,
      houseColor: outcome?.color_hex ?? null,
    }
  })

  return (
    <div className="app-shell">
      {/* Header */}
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
            Top Stories
          </span>
        </div>
      </header>

      {/* Main content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 24px 64px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          {/* Page title */}
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <h1 style={{
              fontFamily: D.display,
              fontSize: 'clamp(32px, 6vw, 48px)',
              fontWeight: 700,
              fontStyle: 'italic',
              color: 'var(--text)',
              marginBottom: '12px',
              letterSpacing: '-0.02em',
            }}>
              Top Stories
            </h1>
            <p style={{
              fontFamily: D.body,
              fontSize: '15px',
              color: 'var(--text-muted)',
              lineHeight: 1.6,
            }}>
              The most loved stories from our wizarding community
            </p>
          </div>

          {/* Stories list */}
          {formattedStories.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '64px 24px',
              background: 'var(--bg-card)',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
            }}>
              <p style={{ fontFamily: D.display, fontSize: '20px', fontStyle: 'italic', color: 'var(--text-dim)', marginBottom: '8px' }}>
                No stories yet
              </p>
              <p style={{ fontFamily: D.body, fontSize: '14px', color: 'var(--text-muted)' }}>
                Be the first to create and share a story!
              </p>
              <Link href="/" className="btn-primary" style={{ marginTop: '24px', display: 'inline-flex' }}>
                Create Your Story
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {formattedStories.map((story, index) => (
                <TopStoryCard key={story.id} index={index} story={story} />
              ))}
            </div>
          )}

          {/* CTA */}
          <div style={{
            textAlign: 'center',
            marginTop: '48px',
            padding: '32px 24px',
            background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-2) 100%)',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
          }}>
            <p style={{
              fontFamily: D.display,
              fontSize: '20px',
              fontStyle: 'italic',
              color: 'var(--text)',
              marginBottom: '16px',
            }}>
              Want to join the leaderboard?
            </p>
            <Link href="/" className="btn-primary">
              Create Your Story — $2
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
