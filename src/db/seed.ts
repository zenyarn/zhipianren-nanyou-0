import { sql } from 'drizzle-orm';

import { boyfriends } from '../lib/boyfriends';

import { db, boyfriendProfiles, pool } from './index';

async function main() {
  await db
    .insert(boyfriendProfiles)
    .values(
      boyfriends.map((boyfriend, index) => ({
        id: boyfriend.id,
        name: boyfriend.name,
        age: boyfriend.age,
        style: boyfriend.style,
        description: boyfriend.description,
        traits: boyfriend.traits,
        avatarUrl: boyfriend.avatar,
        systemPrompt: boyfriend.systemPrompt,
        sortOrder: index,
      }))
    )
    .onConflictDoUpdate({
      target: boyfriendProfiles.id,
      set: {
        name: sql`excluded.name`,
        age: sql`excluded.age`,
        style: sql`excluded.style`,
        description: sql`excluded.description`,
        traits: sql`excluded.traits`,
        avatarUrl: sql`excluded.avatar_url`,
        systemPrompt: sql`excluded.system_prompt`,
        sortOrder: sql`excluded.sort_order`,
        updatedAt: sql`now()`,
      },
    });
}

main()
  .then(async () => {
    await pool.end();
  })
  .catch(async (error) => {
    console.error('Failed to seed database:', error);
    await pool.end();
    process.exit(1);
  });
