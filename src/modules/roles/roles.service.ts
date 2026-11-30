import { QueryTypes } from "sequelize";
import { sequelize } from "../../db/sequelize";
import { CustomRole, ROLES } from "../../models";
import { badRequest } from "../../lib/errors";

const STANDARD: readonly string[] = ROLES;
const STANDARD_LOWER = new Set(STANDARD.map((r) => r.toLowerCase()));
const MAX_ROLE_LEN = 40;

export const rolesService = {
  // The effective role catalog: the built-in ROLES followed by any custom roles
  // an executive admin has added (alphabetical, de-duplicated against the
  // built-ins case-insensitively).
  async list(): Promise<string[]> {
    const custom = await CustomRole.findAll({ order: [["name", "ASC"]] });
    const seen = new Set(STANDARD.map((r) => r.toLowerCase()));
    const extra: string[] = [];
    for (const c of custom) {
      const key = c.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      extra.push(c.name);
    }
    return [...STANDARD, ...extra];
  },

  // Validate a set of roles against the catalog and return them in canonical
  // spelling (so "frontend" is stored as "Frontend"), de-duplicated. Throws on
  // any role that isn't in the catalog. Used by both self-service (/me) and the
  // exec setRoles path so storage never drifts.
  // Titles must come from the catalog, except ones the person already holds, so an old title doesn't block saving.
  async normalize(roles: string[], alreadyHeld: string[] = []): Promise<string[]> {
    const byLower = new Map([...alreadyHeld, ...(await this.list())].map((r) => [r.toLowerCase(), r]));
    const out: string[] = [];
    const seen = new Set<string>();
    const invalid: string[] = [];
    for (const raw of roles) {
      const canonical = byLower.get(raw.trim().toLowerCase());
      if (!canonical) {
        invalid.push(raw);
        continue;
      }
      if (seen.has(canonical)) continue;
      seen.add(canonical);
      out.push(canonical);
    }
    if (invalid.length) throw badRequest(`Unknown role(s): ${invalid.join(", ")}`);
    return out;
  },

  // Exec-only: add a new role to the catalog so everyone can pick it. Idempotent
  // on case — adding a role that already exists (built-in or custom) is rejected
  // rather than creating a near-duplicate. Returns the updated catalog.
  async add(name: string, createdBy: string | null): Promise<string[]> {
    const trimmed = name.trim();
    if (!trimmed) throw badRequest("Role name is required");
    if (trimmed.length > MAX_ROLE_LEN) {
      throw badRequest(`Role name must be ${MAX_ROLE_LEN} characters or fewer`);
    }
    const existing = await this.list();
    if (existing.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      throw badRequest(`A role called "${trimmed}" already exists`);
    }
    await CustomRole.create({ name: trimmed, createdBy });
    return this.list();
  },

  // Find a custom role by name (case-insensitive). Returns null for built-in
  // roles (which can't be renamed/removed) and unknown names.
  isStandard(name: string): boolean {
    return STANDARD_LOWER.has(name.trim().toLowerCase());
  },

  async findCustom(name: string): Promise<CustomRole | null> {
    const key = name.trim().toLowerCase();
    if (!key || STANDARD_LOWER.has(key)) return null;
    const all = await CustomRole.findAll();
    return all.find((c) => c.name.toLowerCase() === key) ?? null;
  },

  // Exec-only: rename a custom role everywhere — the catalog entry and every
  // member currently tagged with it — in one transaction. Built-in roles can't
  // be renamed. Returns the updated catalog.
  async rename(from: string, to: string): Promise<string[]> {
    const role = await this.findCustom(from);
    if (!role) throw badRequest("Only custom roles can be renamed");
    const target = to.trim();
    if (!target) throw badRequest("Role name is required");
    if (target.length > MAX_ROLE_LEN) {
      throw badRequest(`Role name must be ${MAX_ROLE_LEN} characters or fewer`);
    }
    const existing = await this.list();
    const clashes = existing.some(
      (r) => r.toLowerCase() === target.toLowerCase() && r.toLowerCase() !== role.name.toLowerCase(),
    );
    if (clashes) throw badRequest(`A role called "${target}" already exists`);

    const old = role.name;
    if (old !== target) {
      await sequelize.transaction(async (tx) => {
        role.name = target;
        await role.save({ transaction: tx });
        await sequelize.query(
          `UPDATE users SET roles = array_replace(roles, :old, :new) WHERE :old = ANY(roles)`,
          { replacements: { old, new: target }, type: QueryTypes.UPDATE, transaction: tx },
        );
      });
    }
    return this.list();
  },

  // Exec-only: remove a custom role from the catalog and strip it from every
  // member who has it. Built-in roles can't be removed. Returns the updated
  // catalog.
  async remove(name: string): Promise<string[]> {
    const role = await this.findCustom(name);
    if (!role) throw badRequest("Only custom roles can be removed");
    const old = role.name;
    await sequelize.transaction(async (tx) => {
      await role.destroy({ transaction: tx });
      await sequelize.query(
        `UPDATE users SET roles = array_remove(roles, :old) WHERE :old = ANY(roles)`,
        { replacements: { old }, type: QueryTypes.UPDATE, transaction: tx },
      );
    });
    return this.list();
  },
};
