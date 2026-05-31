'use client';

import { useState, useEffect } from 'react';
import { useSession } from '@/lib/hooks/useSession';

interface LikeButtonProps {
  generationId: string;
  initialLikeCount: number;
  variant?: 'light' | 'dark';
}

const D = {
  body: 'var(--font-body), system-ui, sans-serif',
};

export default function LikeButton({ generationId, initialLikeCount, variant = 'dark' }: LikeButtonProps) {
  const { sessionId, loading: sessionLoading } = useSession();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (!sessionId || sessionLoading) return;

    const checkLikeStatus = async () => {
      try {
        const res = await fetch(`/api/stories/like?generationId=${generationId}&sessionId=${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          setLiked(data.liked);
          setLikeCount(data.likeCount);
          setIsOwner(data.isOwner);
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    };

    checkLikeStatus();
  }, [generationId, sessionId, sessionLoading]);

  const bypassSelfLike = process.env.NEXT_PUBLIC_BYPASS_PAYMENT === 'true';
  
  const handleLike = async () => {
    if (!sessionId || loading) return;
    if (!bypassSelfLike && isOwner) return;

    setAnimating(true);
    const wasLiked = liked;

    // Optimistic update
    setLiked(!liked);
    setLikeCount(prev => wasLiked ? prev - 1 : prev + 1);

    try {
      const res = await fetch('/api/stories/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generationId, sessionId }),
      });

      if (res.ok) {
        const data = await res.json();
        setLiked(data.liked);
        setLikeCount(data.likeCount);
      } else {
        // Revert on error
        setLiked(wasLiked);
        setLikeCount(prev => wasLiked ? prev + 1 : prev - 1);
      }
    } catch {
      // Revert on error
      setLiked(wasLiked);
      setLikeCount(prev => wasLiked ? prev + 1 : prev - 1);
    } finally {
      setTimeout(() => setAnimating(false), 300);
    }
  };

  const isLight = variant === 'light';
  const baseColor = isLight ? 'var(--ink-muted)' : 'var(--text-muted)';
  const activeColor = '#E11D48';
  const hoverBg = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)';

  if (sessionLoading || loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '8px 12px',
        opacity: 0.5,
      }}>
        <HeartIcon filled={false} color={baseColor} />
        <span style={{ fontFamily: D.body, fontSize: '13px', color: baseColor }}>
          {likeCount}
        </span>
      </div>
    );
  }

  // Show non-interactive state for owners (unless in test mode)
  if (!bypassSelfLike && isOwner) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 12px',
          borderRadius: '8px',
          background: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.05)',
        }}
        title="This is your story"
      >
        <HeartIcon filled={false} color={baseColor} />
        <span style={{ fontFamily: D.body, fontSize: '13px', color: baseColor }}>
          {likeCount}
        </span>
      </div>
    );
  }

  return (
    <button
      onClick={handleLike}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '8px 14px',
        borderRadius: '8px',
        border: 'none',
        background: liked ? (isLight ? 'rgba(225,29,72,0.08)' : 'rgba(225,29,72,0.15)') : 'transparent',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        transform: animating ? 'scale(1.1)' : 'scale(1)',
      }}
      onMouseEnter={(e) => {
        if (!liked) e.currentTarget.style.background = hoverBg;
      }}
      onMouseLeave={(e) => {
        if (!liked) e.currentTarget.style.background = 'transparent';
      }}
      title={liked ? 'Unlike this story' : 'Like this story'}
    >
      <HeartIcon filled={liked} color={liked ? activeColor : baseColor} animating={animating && liked} />
      <span style={{
        fontFamily: D.body,
        fontSize: '13px',
        fontWeight: liked ? 600 : 400,
        color: liked ? activeColor : baseColor,
        transition: 'color 0.2s ease',
      }}>
        {likeCount}
      </span>
    </button>
  );
}

function HeartIcon({ filled, color, animating }: { filled: boolean; color: string; animating?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        transition: 'all 0.2s ease',
        transform: animating ? 'scale(1.2)' : 'scale(1)',
      }}
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
