/**
 * Builds the final prompt sent to the AI model.
 */
export function buildPrompt(
  scenario: string,
  customTwist: string | undefined,
  houseList: string,
): string {
  const twist = customTwist
    ? `\n\nThe user added this personal twist: "${customTwist}"`
    : '';

  return `You are a creative Harry Potter storyteller writing in the style of J.K. Rowling. A user has chosen the following scenario:

"${scenario}"${twist}

Write an immersive, richly detailed Harry Potter story chapter of approximately 2,500–3,000 words based on this scenario. This should read like ¾ of a full Harry Potter chapter — with scene-setting, dialogue, atmosphere, and character development in J.K. Rowling's narrative style.

The story should:
- Begin with a compelling chapter title on the first line, formatted as: # Chapter Title
- Be written in second person ("you") so the reader is the protagonist
- Be immersive and fit the tone and world of J.K. Rowling's Harry Potter series
- Reveal what Hogwarts house the protagonist belongs to through their actions, values, and choices — not by stating it directly until the very end
- Include vivid sensory details, authentic wizarding world elements, and natural dialogue
- Build to a meaningful, memorable conclusion that reflects the protagonist's core traits
- End on a satisfying note that leaves the reader with a strong sense of who they are in this world

After the story, output a JSON block (wrapped in \`\`\`json ... \`\`\`) with exactly these fields:
{
  "house": "<one of: gryffindor | hufflepuff | ravenclaw | slytherin>",
  "title": "<the chapter title you used at the top, without the # prefix>",
  "summary": "<2–3 sentence summary suitable for a share card, written in third person>"
}

Available houses and their traits:
${houseList}`;
}
