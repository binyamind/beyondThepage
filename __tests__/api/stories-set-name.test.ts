import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Supabase client
const mockSupabase = {
  from: vi.fn(() => mockSupabase),
  select: vi.fn(() => mockSupabase),
  update: vi.fn(() => mockSupabase),
  eq: vi.fn(() => mockSupabase),
  single: vi.fn(),
};

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => mockSupabase,
}));

// Import after mocking
import { POST } from '@/app/api/stories/set-name/route';
import { NextRequest } from 'next/server';

function createRequest(body: object): NextRequest {
  return new NextRequest('http://localhost:3000/api/stories/set-name', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('POST /api/stories/set-name', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 if generationId is missing', async () => {
    const req = createRequest({ sessionId: 'session-123', creatorName: 'Test User' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('required');
  });

  it('returns 400 if sessionId is missing', async () => {
    const req = createRequest({ generationId: 'gen-123', creatorName: 'Test User' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('required');
  });

  it('returns 400 if creatorName is missing', async () => {
    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('required');
  });

  it('returns 400 if creatorName is empty after trimming', async () => {
    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123', creatorName: '   ' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain('empty');
  });

  it('returns 404 if generation does not exist', async () => {
    mockSupabase.single.mockResolvedValueOnce({ data: null, error: { message: 'Not found' } });

    const req = createRequest({ generationId: 'invalid-gen', sessionId: 'session-123', creatorName: 'Test User' });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it('returns 403 if generation belongs to different session', async () => {
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'other-session' }, 
      error: null 
    });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123', creatorName: 'Test User' });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toContain('authorized');
  });

  it('successfully sets creator name', async () => {
    // Generation found and owned by session
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123' }, 
      error: null 
    });
    // Update generation succeeds
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });
    // Update session succeeds
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123', creatorName: 'Test User' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.creatorName).toBe('Test User');
  });

  it('trims whitespace from name', async () => {
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123' }, 
      error: null 
    });
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });

    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123', creatorName: '  Test User  ' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.creatorName).toBe('Test User');
  });

  it('truncates name to 50 characters', async () => {
    mockSupabase.single.mockResolvedValueOnce({ 
      data: { id: 'gen-123', session_id: 'session-123' }, 
      error: null 
    });
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });
    mockSupabase.update.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValueOnce({ error: null }),
    });

    const longName = 'A'.repeat(100);
    const req = createRequest({ generationId: 'gen-123', sessionId: 'session-123', creatorName: longName });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.creatorName.length).toBe(50);
  });
});
