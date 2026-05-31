interface Outcome {
  id: string;
  outcome_key: string;
}

export interface ParsedOutput {
  storyFull: string;
  chapterTitle: string | null;
  storySummary: string | null;
  houseKey: string | null;
  outcomeId: string | null;
}

/**
 * Parses the AI model's response into structured fields.
 *
 * Expected format:
 *   # Chapter Title
 *   <story prose>
 *   ```json
 *   { "house": "...", "title": "...", "summary": "..." }
 *   ```
 */
export function parseAiOutput(content: string, outcomes: Outcome[]): ParsedOutput {
  // Extract JSON block
  const jsonMatch = content.match(/```json\s*([\s\S]*?)```/);
  let houseKey: string | null = null;
  let storySummary: string | null = null;
  let chapterTitle: string | null = null;

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1]) as {
        house?: string;
        title?: string;
        summary?: string;
      };
      houseKey = parsed.house ?? null;
      storySummary = parsed.summary ?? null;
      chapterTitle = parsed.title ?? null;
    } catch {
      // fall through with nulls
    }
  }

  // Remove the JSON block from story text
  let storyFull = content.replace(/```json[\s\S]*?```/, '').trim();

  // Strip leading # heading if present (extract title from it as fallback)
  const titleMatch = storyFull.match(/^#\s+(.+)/m);
  if (titleMatch) {
    if (!chapterTitle) chapterTitle = titleMatch[1].trim();
    storyFull = storyFull.replace(/^#\s+.+\n?/, '').trim();
  }

  const outcome = outcomes.find(o => o.outcome_key === houseKey);

  return {
    storyFull,
    chapterTitle,
    storySummary,
    houseKey,
    outcomeId: outcome?.id ?? null,
  };
}
