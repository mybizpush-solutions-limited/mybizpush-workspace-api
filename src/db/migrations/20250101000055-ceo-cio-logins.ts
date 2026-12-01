import { randomUUID } from "node:crypto";
import { QueryTypes } from "sequelize";
import type { Migration } from "../umzug";
import { PEOPLE, POSITIONS } from "../seed/data";

// Sign-in moves (password and history kept): the CIO to his own address, the CEO to ceo@ by choice.
const MOVED_LOGINS: [from: string, to: string][] = [
  ["cio@mybizpush.com", "ifeanyi.david@mybizpush.com"],
  ["andy@mybizpush.com", "ceo@mybizpush.com"],
];

type Row = { id: string };

// The CEO and CIO were missing from the staff list, so the earlier alignment suspended them.
// This restores them, moves their sign-in, and records the CIO position.
export const up: Migration = async ({ context: qi }) => {
  const db = qi.sequelize;
  const one = async (sql: string, replacements: Record<string, unknown>) => (await db.query<Row>(sql, { replacements, type: QueryTypes.SELECT }))[0];

  for (const [from, to] of MOVED_LOGINS) {
    const current = await one(`SELECT id FROM users WHERE lower(email) = :from`, { from });
    if (!current || (await one(`SELECT id FROM users WHERE lower(email) = :to`, { to }))) continue;
    await db.query(`UPDATE users SET email = :to, updated_at = now() WHERE id = :id`, { replacements: { to, id: current.id } });
  }

  for (const key of ["andrew", "ifeanyi"]) {
    const person = PEOPLE.find((p) => p.key === key)!;
    await db.query(
      `UPDATE users SET roles = ARRAY[:titles]::varchar[], access_level = :level, chief_badge = true, status = 'active', suspended_at = NULL, suspended_reason = NULL, updated_at = now()
        WHERE lower(email) = lower(:email)`,
      { replacements: { titles: person.titles, level: person.accessLevel, email: person.email } },
    );
  }

  for (const position of POSITIONS.filter((p) => p.email === "cio@mybizpush.com")) {
    const holder = PEOPLE.find((p) => p.key === position.holder)!;
    const user = await one(`SELECT id FROM users WHERE lower(email) = lower(:email)`, { email: holder.email });
    await db.query(
      `INSERT INTO positions (id, title, email, holder_id, created_at, updated_at)
       VALUES (:id, :title, :email, :holder, now(), now())
       ON CONFLICT (email) DO UPDATE SET holder_id = COALESCE(positions.holder_id, EXCLUDED.holder_id)`,
      { replacements: { id: randomUUID(), title: position.title, email: position.email, holder: user?.id ?? null } },
    );
  }

  for (const name of ["Chief Executive Officer", "Chief Information Officer"]) {
    await db.query(
      `INSERT INTO custom_roles (id, name, created_at, updated_at)
       SELECT gen_random_uuid(), :name, now(), now() WHERE NOT EXISTS (SELECT 1 FROM custom_roles WHERE lower(name) = lower(:name))`,
      { replacements: { name } },
    );
  }
};

export const down: Migration = async () => {};
