import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const DB_URL = process.argv[2];
if (!DB_URL) {
  console.error('Usage: node scripts/migrate.mjs <DATABASE_URL>');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: DB_URL,
  ssl: { rejectUnauthorized: false },
});

const migrationFiles = [
  '001_universes.sql',
  '002_universe_outcomes.sql',
  '003_pre_configured_prompts.sql',
  '004_anonymous_sessions.sql',
  '005_payments.sql',
  '006_generations.sql',
  '007_share_events.sql',
  '008_share_clicks.sql',
  '009_rls_policies.sql',
  '010_triggers.sql',
];

try {
  await client.connect();
  console.log('Connected to database.\n');

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(
      path.join(root, 'supabase/migrations', file),
      'utf8',
    );
    try {
      await client.query(sql);
      console.log(`  ✓ ${file}`);
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log(`  ⊘ ${file} (already exists)`);
      } else {
        console.error(`  ✗ ${file}: ${err.message}`);
      }
    }
  }

  const seed = fs.readFileSync(path.join(root, 'supabase/seed.sql'), 'utf8');
  try {
    await client.query(seed);
    console.log(`  ✓ seed.sql`);
  } catch (err) {
    if (
      err.message.includes('duplicate') ||
      err.message.includes('already exists')
    ) {
      console.log(`  ⊘ seed.sql (already seeded)`);
    } else {
      console.error(`  ✗ seed.sql: ${err.message}`);
    }
  }

  console.log('\nDone! Reload the app.');
} catch (err) {
  console.error('Connection failed:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
