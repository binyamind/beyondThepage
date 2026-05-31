import { describe, it, expect } from 'vitest';
import { buildPrompt } from '@/lib/generate/prompt';

describe('buildPrompt', () => {
  const scenario = 'You discover a hidden chamber beneath the library.';
  const houseList = `- Gryffindor: Brave and daring\n- Hufflepuff: Loyal and patient\n- Ravenclaw: Witty and wise\n- Slytherin: Ambitious and cunning`;

  it('includes the scenario in the prompt', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).toContain(scenario);
  });

  it('includes all four houses in the prompt', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).toContain('Gryffindor');
    expect(prompt).toContain('Hufflepuff');
    expect(prompt).toContain('Ravenclaw');
    expect(prompt).toContain('Slytherin');
  });

  it('includes custom twist when provided', () => {
    const twist = 'Set it in modern New York';
    const prompt = buildPrompt(scenario, twist, houseList);
    expect(prompt).toContain(twist);
    expect(prompt).toContain('personal twist');
  });

  it('does not include twist section when customTwist is undefined', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).not.toContain('personal twist');
  });

  it('does not include twist section when customTwist is empty string', () => {
    const prompt = buildPrompt(scenario, '', houseList);
    expect(prompt).not.toContain('personal twist');
  });

  it('requests chapter title format', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).toContain('# Chapter Title');
  });

  it('requests a JSON block with house, title, and summary fields', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).toContain('"house"');
    expect(prompt).toContain('"title"');
    expect(prompt).toContain('"summary"');
    expect(prompt).toContain('```json');
  });

  it('requests 2500-3000 word story length', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt).toMatch(/2[,.]?500/);
    expect(prompt).toMatch(/3[,.]?000/);
  });

  it('instructs second-person narration', () => {
    const prompt = buildPrompt(scenario, undefined, houseList);
    expect(prompt.toLowerCase()).toContain('second person');
  });
});
