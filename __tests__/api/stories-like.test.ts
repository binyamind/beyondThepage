import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Supabase client
const mockSupabase = {
  from: vi.fn(() => mockSupabase),
  select: vi.fn(() => mockSupabase),
  insert: vi.fn(() => mockSupabase),
  delete: vi.fn(() => mockSupabase),
  eq: vi.fn(() => mockSupabase),
  single: vi.fn(),
};

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => mockSupabase,
}));

// Import after mocking
import { POST, GET } from '@/app/api/stories/like/route';
import { NextRequest } from 'next/server';

function createRequest(body: object, method = 'POST'): NextRequest {
  return new NextRequest('http://localhost:3000/api/stories/like', {
    method,
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

function createGetRequest(params: Record<string, string>): NextRequest {
  const url = new URL('http://localhost:3000/api/stories/like');
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return new NextRequest(url, { method: 'GET' });
}

describe('POST /api/stories/like', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 if generationId is missing', async () => {
    const req = createRequest({ sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('required');
  });

  it('returns 400 if sessionId is missing', async () => {
    const req = createRequest({ generationId: 'gen-123' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('required');
  });

  it('returns 401 if session does not exist', async () => {
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: { message: 'Not found' } });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'invalid-session' });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 404 if generation does not exist', async () => {
    // Session exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'session-123' }, error: null });
    // Generation not found
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: { message: 'Not found' } });

    const req = createRequest({ generationId: 'invalid-gen', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it('returns 403 if trying to like own story (when bypass disabled)', async () => {
    const originalEnv = process.env.BYPASS_PAYMENT;
    process.env.BYPASS_PAYMENT = 'false';

    // Session exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'session-123' }, error: null });
    // Generation belongs to same session
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123', like_count: 0 }, 
      error: null 
    });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toContain('cannot like your own');

    process.env.BYPASS_PAYMENT = originalEnv;
  });

  it('allows liking own story when bypass is enabled', async () => {
    const originalEnv = process.env.BYPASS_PAYMENT;
    process.env.BYPASS_PAYMENT = 'true';

    // Session exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'session-123' }, error: null });
    // Generation belongs to same session
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123', like_count: 0 }, 
      error: null 
    });
    // No existing rating
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: null });
    // Insert succeeds
    mockSupabase.insert.mockResolvedValueOnce({ error: null });
    // Get updated count
    mockSupabase.single.mockResolvedValueOnce({ data: { like_count: 1 }, error: null });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.liked).toBe(true);

    process.env.BYPASS_PAYMENT = originalEnv;
  });

  it('likes a story successfully', async () => {
    // Session exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'session-123' }, error: null });
    // Generation exists (different owner)
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'other-session', like_count: 5 }, 
      error: null 
    });
    // No existing rating
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: null });
    // Insert succeeds
    mockSupabase.insert.mockResolvedValueOnce({ error: null });
    // Get updated count
    mockSupabase.single.mockResolvedValueOnce({ data: { like_count: 6 }, error: null });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.liked).toBe(true);
    expect(data.likeCount).toBe(6);
  });

  it('unlikes a story if already liked', async () => {
    // Session exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'session-123' }, error: null });
    // Generation exists
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'other-session', like_count: 5 }, 
      error: null 
    });
    // Existing rating found
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'rating-123' }, error: null });
    // Delete succeeds
    mockSupabase.delete.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });
    // Get updated count
    mockSupabase.single.mockResolvedValueOnce({ data: { like_count: 4 }, error: null });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.liked).toBe(false);
    expect(data.likeCount).toBe(4);
  });
});

describe('GET /api/stories/like', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 if generationId is missing', async () => {
    const req = createGetRequest({ sessionId: 'session-123' });
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 if sessionId is missing', async () => {
    const req = createGetRequest({ generationId: 'gen-123' });
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it('returns like status correctly', async () => {
    // Generation exists
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'other-session', like_count: 10 }, 
      error: null 
    });
    // Rating exists
    mockSupabase.single.mockResolvedValueOnce({ data: { id: 'rating-123' }, error: null });

    const req = createGetRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.liked).toBe(true);
    expect(data.likeCount).toBe(10);
    expect(data.isOwner).toBe(false);
  });

  it('identifies owner correctly', async () => {
    // Generation exists (same owner)
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123', like_count: 5 }, 
      error: null 
    });
    // No rating
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: null });

    const req = createGetRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.liked).toBe(false);
    expect(data.isOwner).toBe(true);
  });
});
