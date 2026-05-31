import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the ai and @ai-sdk/anthropic modules before importing validate
vi.mock('ai', () => ({
  generateText: vi.fn(),
}));

vi.mock('@ai-sdk/anthropic', () => ({
  anthropic: vi.fn(() => 'mocked-model'),
}));

import { generateText } from 'ai';
import { validateUserPrompt } from '@/lib/generate/validate';

const mockGenerateText = vi.mocked(generateText);

function mockValidationResponse(appropriate: boolean, harryPotter: boolean, reason = '') {
  mockGenerateText.mockResolvedValueOnce({
    text: JSON.stringify({ appropriate, harryPotter, reason }),
  } as never);
}

describe('validateUserPrompt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects empty string without calling AI', async () => {
    const result = await validateUserPrompt('');
    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it('rejects whitespace-only string without calling AI', async () => {
    const result = await validateUserPrompt('   ');
    expect(result.valid).toBe(false);
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it('rejects text over 500 characters without calling AI', async () => {
    const long = 'a'.repeat(501);
    const result = await validateUserPrompt(long);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('500');
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it('returns valid for a good HP prompt', async () => {
    mockValidationResponse(true, true, '');
    const result = await validateUserPrompt('You discover a secret room in Hogwarts.');
    expect(result.valid).toBe(true);
    expect(mockGenerateText).toHaveBeenCalledOnce();
  });

  it('rejects inappropriate content', async () => {
    mockValidationResponse(false, true, 'Contains violent content.');
    const result = await validateUserPrompt('Something violent and inappropriate.');
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('Contains violent content.');
  });

  it('rejects non-HP content', async () => {
    mockValidationResponse(true, false, 'Not related to Harry Potter.');
    const result = await validateUserPrompt('Write me a recipe for pasta.');
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('Not related to Harry Potter.');
  });

  it('fails open (returns valid) when AI call throws', async () => {
    mockGenerateText.mockRejectedValueOnce(new Error('Network error'));
    const result = await validateUserPrompt('Some HP prompt');
    expect(result.valid).toBe(true);
  });

  it('fails open when AI returns malformed JSON', async () => {
    mockGenerateText.mockResolvedValueOnce({ text: 'not json at all' } as never);
    const result = await validateUserPrompt('Some HP prompt');
    expect(result.valid).toBe(true);
  });

  it('uses fallback reason when AI provides empty reason', async () => {
    mockValidationResponse(false, true, '');
    const result = await validateUserPrompt('Inappropriate content');
    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('calls AI with the user text included in the message', async () => {
    mockValidationResponse(true, true, '');
    const text = 'Find the Chamber of Secrets';
    await validateUserPrompt(text);

    const callArgs = mockGenerateText.mock.calls[0][0] as { messages: Array<{ content: string }> };
    expect(callArgs.messages[0].content).toContain(text);
  });
});
