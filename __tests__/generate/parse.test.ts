import { describe, it, expect } from 'vitest';
import { parseAiOutput } from '@/lib/generate/parse';

const OUTCOMES = [
  { id: 'g-id', outcome_key: 'gryffindor' },
  { id: 'h-id', outcome_key: 'hufflepuff' },
  { id: 'r-id', outcome_key: 'ravenclaw' },
  { id: 's-id', outcome_key: 'slytherin' },
];

describe('parseAiOutput', () => {
  it('extracts house, title, and summary from JSON block', () => {
    const content = `# The Hidden Chamber

The library was quiet at midnight.

You found the door behind the bookshelf.

\`\`\`json
{
  "house": "ravenclaw",
  "title": "The Hidden Chamber",
  "summary": "A curious student discovers a secret room beneath Hogwarts library."
}
\`\`\``;

    const result = parseAiOutput(content, OUTCOMES);

    expect(result.houseKey).toBe('ravenclaw');
    expect(result.outcomeId).toBe('r-id');
    expect(result.chapterTitle).toBe('The Hidden Chamber');
    expect(result.storySummary).toBe(
      'A curious student discovers a secret room beneath Hogwarts library.',
    );
    expect(result.storyFull).toContain('The library was quiet at midnight.');
    expect(result.storyFull).not.toContain('```json');
    expect(result.storyFull).not.toMatch(/^#\s/m);
  });

  it('strips the leading H1 from storyFull', () => {
    const content = `# Chapter One: The Owl

Story begins here.

\`\`\`json
{"house": "gryffindor", "title": "Chapter One: The Owl", "summary": "A brave student."}
\`\`\``;

    const result = parseAiOutput(content, OUTCOMES);
    expect(result.storyFull).not.toMatch(/^#/m);
    expect(result.storyFull).toContain('Story begins here.');
  });

  it('falls back to H1 title when JSON title is missing', () => {
    const content = `# Fallback Title

Story text here.

\`\`\`json
{"house": "hufflepuff", "summary": "A loyal friend."}
\`\`\``;

    const result = parseAiOutput(content, OUTCOMES);
    expect(result.chapterTitle).toBe('Fallback Title');
  });

  it('returns null outcomeId for unknown house key', () => {
    const content = `Story.

\`\`\`json
{"house": "unknownhouse", "title": "T", "summary": "S"}
\`\`\``;

    const result = parseAiOutput(content, OUTCOMES);
    expect(result.houseKey).toBe('unknownhouse');
    expect(result.outcomeId).toBeNull();
  });

  it('handles missing JSON block gracefully', () => {
    const content = `# No JSON Here\n\nJust a story with no json block at the end.`;

    const result = parseAiOutput(content, OUTCOMES);
    expect(result.houseKey).toBeNull();
    expect(result.storySummary).toBeNull();
    expect(result.chapterTitle).toBe('No JSON Here');
    expect(result.storyFull).toContain('Just a story');
  });

  it('handles malformed JSON gracefully', () => {
    const content = `Story.

\`\`\`json
{ this is not valid json
\`\`\``;

    const result = parseAiOutput(content, OUTCOMES);
    expect(result.houseKey).toBeNull();
    expect(result.storySummary).toBeNull();
    expect(result.storyFull).toBe('Story.');
  });

  it('handles empty content', () => {
    const result = parseAiOutput('', OUTCOMES);
    expect(result.houseKey).toBeNull();
    expect(result.storyFull).toBe('');
    expect(result.chapterTitle).toBeNull();
  });

  it('maps all four house keys to correct outcome IDs', () => {
    const houses = ['gryffindor', 'hufflepuff', 'ravenclaw', 'slytherin'] as const;
    const expectedIds = ['g-id', 'h-id', 'r-id', 's-id'];

    houses.forEach((house, i) => {
      const content = `\`\`\`json\n{"house": "${house}", "title": "T", "summary": "S"}\n\`\`\``;
      const result = parseAiOutput(content, OUTCOMES);
      expect(result.outcomeId).toBe(expectedIds[i]);
    });
  });
});
