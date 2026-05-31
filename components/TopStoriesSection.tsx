'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const D = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
};

interface TopStory {
  id: string;
  shareToken: string;
  chapterTitle: string | null;
  summary: string | null;
  likeCount: number;
  createdAt: string;
  houseName: string | null;
  houseColor: string | null;
  creatorName: string | null;
}

export default function TopStoriesSection() {
  const [stories, setStories] = useState<TopStory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopStories = async () => {
      try {
        const res = await fetch('/api/stories/top?limit=5');
        if (res.ok) {
          const data = await res.json();
          setStories(data.stories);
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    };

    fetchTopStories();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p style={{ fontFamily: D.body, fontSize: '13px', color: 'var(--text-muted)' }}>
          Loading top stories...
        </p>
      </div>
    );
  }

  if (stories.length === 0) {
    return null;
  }

  return (
    <div style={{ padding: '20px 20px 24px' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px',
      }}>
        <p style={{
          fontFamily: D.body,
          fontSize: '10px',
          fontWeight: 500,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'var(--text-muted)',
        }}>
          Top Stories
        </p>
        <Link
          href="/top"
          style={{
            fontFamily: D.body,
            fontSize: '12px',
            color: 'var(--accent)',
            textDecoration: 'none',
          }}
        >
          View all →
        </Link>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {stories.map((story, index) => (
          <Link
            key={story.id}
            href={`/share/${story.shareToken}`}
            style={{ textDecoration: 'none' }}
          >
            <div
              className="top-story-mini"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                transition: 'all 0.15s ease',
              }}
            >
              {/* Rank */}
              <span style={{
                fontFamily: D.display,
                fontSize: '14px',
                fontWeight: 700,
                fontStyle: 'italic',
                color: index < 3 ? 'var(--accent)' : 'var(--text-muted)',
                width: '20px',
                textAlign: 'center',
              }}>
                {index + 1}
              </span>

              {/* House dot */}
              {story.houseColor && (
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: story.houseColor,
                  flexShrink: 0,
                }} />
              )}

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontFamily: D.body,
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {story.chapterTitle ?? 'Untitled Story'}
                </p>
                {story.creatorName && (
                  <p style={{
                    fontFamily: D.body,
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                  }}>
                    by {story.creatorName}
                  </p>
                )}
              </div>

              {/* Likes */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#E11D48" stroke="#E11D48" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span style={{
                  fontFamily: D.body,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#E11D48',
                }}>
                  {story.likeCount}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
