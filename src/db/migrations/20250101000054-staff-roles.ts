import { randomUUID } from "node:crypto";
import { QueryTypes } from "sequelize";
import type { Migration } from "../umzug";
import { addRolePermissions, removeRolePermissions } from "../migration-helpers";
import { SEED_ROLES } from "../../modules/access/catalog";
import { PEOPLE, ROLE_ASSIGNMENTS } from "../seed/data";

const NEW_ROLES = ["creative", "social_media", "content_lead", "marketer", "front_desk"];

// Gives every staff member the role their job needs, lets chiefs suspend staff, and makes the COO
// executive admin so someone can manage roles. Assignments are added once; later edits in the app stay.
export const up: Migration = async ({ context: qi }) => {
  const db = qi.sequelize;
  const now = new Date();
  for (const role of SEED_ROLES.filter((r) => NEW_ROLES.includes(r.key))) {
    await db.query(
      `INSERT INTO access_roles (id, key, name, description, is_system, default_scope, permissions, created_at, updated_at)
       VALUES (:id, :key, :name, :description, :system, :scope, ARRAY[:perms]::varchar[], :now, :now)
       ON CONFLICT (key) DO NOTHING`,
      { replacements: { id: randomUUID(), key: role.key, name: role.name, description: role.description, system: role.system, scope: role.defaultScope, perms: role.permissions, now } },
    );
  }
  await addRolePermissions(qi, { chief: ["staff.suspend"] });

  const coo = PEOPLE.find((person) => person.key === "stephen")!;
  await db.query(`UPDATE users SET access_level = 'executive_admin', chief_badge = true, updated_at = now() WHERE lower(email) = lower(:email)`, { replacements: { email: coo.email } });

  for (const spec of ROLE_ASSIGNMENTS.filter((a) => NEW_ROLES.includes(a.role))) {
    const email = PEOPLE.find((person) => person.key === spec.person)?.email;
    if (!email) continue;
    const [user] = await db.query<{ id: string }>(`SELECT id FROM users WHERE lower(email) = lower(:email)`, { replacements: { email }, type: QueryTypes.SELECT });
    const [role] = await db.query<{ id: string }>(`SELECT id FROM access_roles WHERE key = :key`, { replacements: { key: spec.role }, type: QueryTypes.SELECT });
    if (!user || !role) continue;
    await db.query(
      `INSERT INTO access_assignments (id, role_id, subject_type, subject_id, scope_type, scope_id, created_at)
       SELECT :id, :roleId, 'user', :userId, 'organization', NULL, now()
        WHERE NOT EXISTS (SELECT 1 FROM access_assignments WHERE role_id = :roleId AND subject_type = 'user' AND subject_id = :userId AND scope_type = 'organization' AND scope_id IS NULL)`,
      { replacements: { id: randomUUID(), roleId: role.id, userId: user.id } },
    );
  }
};

export const down: Migration = async ({ context: qi }) => {
  await removeRolePermissions(qi, { chief: ["staff.suspend"] });
};
