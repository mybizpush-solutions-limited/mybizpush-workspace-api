import { QueryTypes } from "sequelize";
import type { Migration } from "../umzug";
import { CUSTOM_TITLES, PEOPLE } from "../seed/data";
import { isOrgManager } from "../../models";

// Accounts that signed in with a role address before positions existed, moved to the person's own address.
const MOVED_LOGINS: Record<string, string> = {
  "cro@mybizpush.com": "stephen.ekele@mybizpush.com",
  "coo@mybizpush.com": "stephen.ekele@mybizpush.com",
  "cto@mybizpush.com": "samson.agbo@mybizpush.com",
  "cfo@mybizpush.com": "gift.amadi@mybizpush.com",
};

type Row = { id: string };

// One-time alignment with the official staff list: the listed people are the current staff, with their
// names, work mode, titles and access; everyone else becomes former staff (suspended, history kept). Runs once,
// like every migration, so people added or edited in the app afterwards are left alone.
export const up: Migration = async ({ context: qi }) => {
  const db = qi.sequelize;
  const one = async (sql: string, replacements: Record<string, unknown>) => (await db.query<Row>(sql, { replacements, type: QueryTypes.SELECT }))[0];

  for (const name of CUSTOM_TITLES) {
    await db.query(
      `INSERT INTO custom_roles (id, name, created_at, updated_at)
       SELECT gen_random_uuid(), :name, now(), now()
        WHERE NOT EXISTS (SELECT 1 FROM custom_roles WHERE lower(name) = lower(:name))`,
      { replacements: { name } },
    );
  }

  for (const [from, to] of Object.entries(MOVED_LOGINS)) {
    const current = await one(`SELECT id FROM users WHERE lower(email) = lower(:from)`, { from });
    if (!current) continue;
    const duplicate = await one(`SELECT id FROM users WHERE lower(email) = lower(:to)`, { to });
    if (duplicate) {
      const used = await one(`SELECT user_id AS id FROM login_events WHERE user_id = :id LIMIT 1`, { id: duplicate.id });
      if (used) {
        console.warn(`[staff list] ${from} and ${to} are both in use; merge them by hand`);
        continue;
      }
      // An account the seed created that nobody ever signed in to: retire it so the person has one account.
      await db.query(`UPDATE users SET email = :retired, status = 'suspended', updated_at = now() WHERE id = :id`, {
        replacements: { id: duplicate.id, retired: `retired-${duplicate.id}@invalid.local` },
      });
    }
    await db.query(`UPDATE users SET email = :to, updated_at = now() WHERE id = :id`, { replacements: { to, id: current.id } });
  }

  for (const person of PEOPLE) {
    await db.query(
      `UPDATE users
          SET name = :name,
              work_mode = :workMode,
              roles = ARRAY[:titles]::varchar[],
              access_level = :accessLevel,
              chief_badge = :chief,
              status = 'active',
              updated_at = now()
        WHERE lower(email) = lower(:email)`,
      { replacements: { name: person.name, workMode: person.workMode, titles: person.titles, accessLevel: person.accessLevel, chief: isOrgManager(person.accessLevel), email: person.email } },
    );
  }

  await db.query(`UPDATE users SET status = 'suspended', updated_at = now() WHERE status = 'active' AND lower(email) NOT IN (:emails)`, {
    replacements: { emails: PEOPLE.map((person) => person.email.toLowerCase()) },
  });
};

export const down: Migration = async () => {
  // Earlier values weren't recorded, so there is nothing to restore.
};
