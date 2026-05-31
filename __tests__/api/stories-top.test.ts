import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Supabase client
const mockSupabase = {
  from: vi.fn(() => mockSupabase),
  select: vi.fn(() => mockSupabase),
  eq: vi.fn(() => mockSupabase),
  gt: vi.fn(() => mockSupabase),
  order: vi.fn(() => mockSupabase),
  limit: vi.fn(),
};

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => mockSupabase,
}));

// Import after mocking
import { GET } from '@/app/api/stories/top/route';
import { NextRequest } from 'next/server';

function createRequest(params: Record<string, string> = {}): NextRequest {
  const url = new URL('http://localhost:3000/api/stories/top');
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return new NextRequest(url, { method: 'GET' });
}

describe('GET /api/stories/top', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns top stories successfully', async () => {
    const mockStories = [
      {
        id: 'gen-1',
        share_token: 'token-1',
        chapter_title: 'The Hidden Chamber',
        story_summary: 'A magical adventure',
        like_count: 10,
        creator_name: 'Harry',
        created_at: '2024-01-01T00:00:00Z',
        universe_outcomes: { display_name: 'Gryffindor', color_hex: '#740001' },
      },
      {
        id: 'gen-2',
        share_token: 'token-2',
        chapter_title: 'The Secret Passage',
        story_summary: 'Another adventure',
        like_count: 5,
        creator_name: null,
        created_at: '2024-01-02T00:00:00Z',
        universe_outcomes: { display_name: 'Slytherin', color_hex: '#1A472A' },
      },
    ];

    mockSupabase.limit.mockResolvedValueOnce({ data: mockStories, error: null });

    const req = createRequest();
    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.stories).toHaveLength(2);
    expect(data.stories[0].shareToken).toBe('token-1');
    expect(data.stories[0].chapterTitle).toBe('The Hidden Chamber');
    expect(data.stories[0].likeCount).toBe(10);
    expect(data.stories[0].creatorName).toBe('Harry');
    expect(data.stories[0].houseName).toBe('Gryffindor');
    expect(data.stories[0].houseColor).toBe('#740001');
  });

  it('respects limit parameter', async () => {
    mockSupabase.limit.mockResolvedValueOnce({ data: [], error: null });

    const req = createRequest({ limit: '5' });
    await GET(req);

    expect(mockSupabase.limit).toHaveBeenCalledWith(5);
  });

  it('caps limit at 50', async () => {
    mockSupabase.limit.mockResolvedValueOnce({ data: [], error: null });

    const req = createRequest({ limit: '100' });
    await GET(req);

    expect(mockSupabase.limit).toHaveBeenCalledWith(50);
  });

  it('uses default limit of 10', async () => {
    mockSupabase.limit.mockResolvedValueOnce({ data: [], error: null });

    const req = createRequest();
    await GET(req);

    expect(mockSupabase.limit).toHaveBeenCalledWith(10);
  });

  it('handles database errors', async () => {
    mockSupabase.limit.mockResolvedValueOnce({ data: null, error: { message: 'Database error' } });

    const req = createRequest();
    const res = await GET(req);
    expect(res.status).toBe(500);

    const data = await res.json();
    expect(data.error).toContain('Failed');
  });

  it('handles array outcomes (join result)', async () => {
    const mockStories = [
      {
        id: 'gen-1',
        share_token: 'token-1',
        chapter_title: 'Test',
        story_summary: 'Test summary',
        like_count: 3,
        creator_name: 'Tester',
        created_at: '2024-01-01T00:00:00Z',
        universe_outcomes: [{ display_name: 'Ravenclaw', color_hex: '#0E1A40' }],
      },
    ];

    mockSupabase.limit.mockResolvedValueOnce({ data: mockStories, error: null });

    const req = createRequest();
    const res = await GET(req);
    const data = await res.json();

    expect(data.stories[0].houseName).toBe('Ravenclaw');
  });

  it('handles missing outcome data', async () => {
    const mockStories = [
      {
        id: 'gen-1',
        share_token: 'token-1',
        chapter_title: 'Test',
        story_summary: 'Test summary',
        like_count: 3,
        creator_name: null,
        created_at: '2024-01-01T00:00:00Z',
        universe_outcomes: null,
      },
    ];

    mockSupabase.limit.mockResolvedValueOnce({ data: mockStories, error: null });

    const req = createRequest();
    const res = await GET(req);
    const data = await res.json();

    expect(data.stories[0].houseName).toBeNull();
    expect(data.stories[0].houseColor).toBeNull();
  });

  it('returns empty array when no stories have likes', async () => {
    mockSupabase.limit.mockResolvedValueOnce({ data: [], error: null });

    const req = createRequest();
    const res = await GET(req);
    const data = await res.json();

    expect(data.stories).toEqual([]);
  });
});
