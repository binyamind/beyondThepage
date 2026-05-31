'use client';

import Link from 'next/link';

const D = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
};

interface TopStoryCardProps {
  index: number;
  story: {
    id: string;
    shareToken: string;
    chapterTitle: string | null;
    summary: string | null;
    likeCount: number;
    creatorName: string | null;
    createdAt: string;
    houseName: string | null;
    houseColor: string | null;
  };
}

export default function TopStoryCard({ index, story }: TopStoryCardProps) {
  return (
    <Link
      href={`/share/${story.shareToken}`}
      style={{ textDecoration: 'none' }}
    >
      <div
        className="top-story-card"
        style={{
          display: 'flex',
          gap: '16px',
          padding: '20px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          transition: 'all 0.2s ease',
          cursor: 'pointer',
        }}
      >
        {/* Rank */}
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: index < 3 
            ? `linear-gradient(135deg, ${story.houseColor ?? 'var(--accent)'}, ${story.houseColor ?? 'var(--accent)'}88)`
            : 'var(--bg-card-2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <span style={{
            fontFamily: D.display,
            fontSize: index < 3 ? '20px' : '16px',
            fontWeight: 700,
            fontStyle: 'italic',
            color: index < 3 ? 'white' : 'var(--text-muted)',
          }}>
            {index + 1}
          </span>
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            {story.houseName && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 10px',
                borderRadius: '100px',
                background: `${story.houseColor}22`,
                border: `1px solid ${story.houseColor}44`,
                fontSize: '11px',
                fontWeight: 500,
                color: story.houseColor ?? 'var(--accent)',
                fontFamily: D.body,
                letterSpacing: '0.04em',
              }}>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: story.houseColor ?? undefined }} />
                {story.houseName}
              </span>
            )}
            <span style={{ fontFamily: D.body, fontSize: '11px', color: 'var(--text-muted)' }}>
              {new Date(story.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            {story.creatorName && (
              <span style={{ fontFamily: D.body, fontSize: '11px', color: 'var(--text-muted)' }}>
                by {story.creatorName}
              </span>
            )}
          </div>

          {story.chapterTitle && (
            <h3 style={{
              fontFamily: D.display,
              fontSize: '17px',
              fontWeight: 600,
              fontStyle: 'italic',
              color: 'var(--text)',
              marginBottom: '6px',
              lineHeight: 1.3,
            }}>
              {story.chapterTitle}
            </h3>
          )}

          {story.summary && (
            <p style={{
              fontFamily: D.body,
              fontSize: '13px',
              color: 'var(--text-dim)',
              lineHeight: 1.5,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {story.summary}
            </p>
          )}
        </div>

        {/* Like count */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 12px',
          borderRadius: '8px',
          background: 'rgba(225,29,72,0.1)',
          flexShrink: 0,
          alignSelf: 'center',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#E11D48" stroke="#E11D48" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span style={{
            fontFamily: D.body,
            fontSize: '14px',
            fontWeight: 600,
            color: '#E11D48',
          }}>
            {story.likeCount}
          </span>
        </div>
      </div>
    </Link>
  );
}
