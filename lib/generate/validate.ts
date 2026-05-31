import { generateText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

const VALIDATION_PROMPT = `You are a content moderator for a Harry Potter fan fiction app for general audiences.

Given the following user-submitted text, evaluate it on two criteria:
1. Is it appropriate for all ages? (No violence, hate speech, explicit content, self-harm, dangerous info)
2. Is it meaningfully related to the Harry Potter / wizarding world? (Not completely unrelated topics like cooking recipes, stock tips, etc.)

Custom twists and variations on Harry Potter scenarios ARE acceptable even if they're creative or unusual.
Completely off-topic text (unrelated to magic, Hogwarts, wizards, or the HP universe) should fail criterion 2.

Respond with ONLY valid JSON in this exact format:
{"appropriate": true|false, "harryPotter": true|false, "reason": "brief reason if invalid, empty string if valid"}`;

/**
 * Validates a user-provided custom prompt or twist.
 * Pre-configured prompts do not need validation.
 */
export async function validateUserPrompt(text: string): Promise<ValidationResult> {
  if (!text || text.trim().length === 0) {
    return { valid: false, reason: 'Prompt cannot be empty' };
  }

  if (text.trim().length > 500) {
    return { valid: false, reason: 'Prompt is too long (max 500 characters)' };
  }

  let raw: string;
  try {
    const { text: responseText } = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      messages: [
        { role: 'user', content: `${VALIDATION_PROMPT}\n\nUser text: "${text.trim()}"` },
      ],
      maxOutputTokens: 120,
    });
    raw = responseText;
  } catch {
    // If validation call fails, allow the request through (fail open)
    return { valid: true };
  }

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { valid: true }; // fail open on parse error

    const parsed = JSON.parse(jsonMatch[0]) as {
      appropriate: boolean;
      harryPotter: boolean;
      reason: string;
    };

    if (!parsed.appropriate) {
      return {
        valid: false,
        reason: parsed.reason || 'Your prompt contains inappropriate content.',
      };
    }

    if (!parsed.harryPotter) {
      return {
        valid: false,
        reason: parsed.reason || 'Your prompt must be related to the Harry Potter universe.',
      };
    }

    return { valid: true };
  } catch {
    return { valid: true }; // fail open on parse error
  }
}
