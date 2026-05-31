-- ============================================================
-- Seed: Harry Potter Universe
-- ============================================================

-- Universe
insert into universes (id, slug, display_name, description, is_active, metadata)
values (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'harry-potter',
  'Harry Potter',
  'The wizarding world of Harry Potter — discover your Hogwarts house and continue the story.',
  true,
  '{"theme": "magic", "setting": "Hogwarts", "era": "post-Battle of Hogwarts"}'
);

-- Houses (universe_outcomes)
insert into universe_outcomes (universe_id, outcome_key, display_name, description, color_hex, sort_order)
values
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'gryffindor',
    'Gryffindor',
    'Brave, daring, and chivalrous. The house of courage and nerve.',
    '#740001',
    1
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'hufflepuff',
    'Hufflepuff',
    'Loyal, patient, and fair. The house of dedication and hard work.',
    '#FFD800',
    2
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'ravenclaw',
    'Ravenclaw',
    'Wise, creative, and sharp-minded. The house of wit and learning.',
    '#0E1A40',
    3
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'slytherin',
    'Slytherin',
    'Ambitious, cunning, and resourceful. The house of determination and self-preservation.',
    '#1A472A',
    4
  );

-- Pre-configured prompts
insert into pre_configured_prompts (universe_id, title, body, is_active, sort_order)
values
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Lost Chamber',
    'You discover a hidden chamber beneath the Hogwarts library that no one knew existed. Inside, you find a peculiar enchanted object and a message from a long-forgotten witch or wizard.',
    true,
    1
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Owl Post Surprise',
    'An owl arrives at Hogwarts with an urgent letter addressed to you — but the sender is someone who supposedly died decades ago. The letter contains a single clue that changes everything.',
    true,
    2
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Forbidden Tournament',
    'Your name is drawn from the Goblet of Fire for a secret, unofficial tournament that even Dumbledore doesn''t know about. The first task takes place at midnight.',
    true,
    3
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Mirror of Erised Revisited',
    'You stumble upon the Mirror of Erised in a disused classroom. But this time, the reflection shows not your deepest desire — it shows your greatest fear, and it begins to move.',
    true,
    4
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'The Unforgivable Garden',
    'Deep in the Forbidden Forest lies a clearing where magical plants grow that are neither listed in Herbology textbooks nor forbidden by Hogwarts rules. You''re the first student to find it.',
    true,
    5
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Ministry Internship Gone Wrong',
    'Your summer internship at the Ministry of Magic takes an unexpected turn when you accidentally overhear a classified conversation that puts you in the middle of a brewing magical conspiracy.',
    true,
    6
  );
