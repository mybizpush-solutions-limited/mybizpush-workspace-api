import { Op } from "sequelize";
import { env } from "../../config/env";
import { forwardRoleAddress, type RoutingMove } from "../../lib/cloudflareEmail";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors";
import { Position, User } from "../../models";
import { can } from "../access/engine";
import { APPROVE_PERMISSION } from "./profileChanges.service";

type Actor = { sub: string };

async function assertManager(actor: Actor) {
  if (!(await can(actor, APPROVE_PERMISSION))) throw forbidden("Only HR, admins or chiefs can manage positions");
}

function normalizeEmail(raw: string) {
  const email = raw.trim().toLowerCase();
  if (!email.endsWith(`@${env.ALLOWED_EMAIL_DOMAIN.toLowerCase()}`)) throw badRequest(`Use a @${env.ALLOWED_EMAIL_DOMAIN} address`);
  return email;
}

async function serialize(position: Position) {
  const holder = position.holderId ? await User.findByPk(position.holderId, { attributes: ["id", "name", "email", "avatarUrl", "avatarColor"] }) : null;
  return {
    id: position.id,
    title: position.title,
    email: position.email,
    holder: holder ? { id: holder.id, name: holder.name, email: holder.email, avatarUrl: holder.avatarUrl ?? null, avatarColor: holder.avatarColor } : null,
    updatedAt: position.updatedAt.toISOString(),
  };
}

export const positionsService = {
  async list(holderId?: string) {
    const rows = await Position.findAll({ where: holderId ? { holderId } : {}, order: [["title", "ASC"]] });
    return Promise.all(rows.map(serialize));
  },

  async create(actor: Actor, input: { title: string; email: string; holderId?: string | null }) {
    await assertManager(actor);
    const email = normalizeEmail(input.email);
    const taken = (await Position.findOne({ where: { email } })) || (await User.findOne({ where: { [Op.or]: [{ email }, { secondaryEmail: email }] }, attributes: ["id"] }));
    if (taken) throw conflict("That address is already in use");
    const position = await Position.create({ title: input.title.trim(), email, createdBy: actor.sub });
    const routing = input.holderId ? (await this.assign(actor, position.id, input.holderId)).routing : ("not_configured" as RoutingMove);
    return { position: await serialize(await position.reload()), routing };
  },

  async update(actor: Actor, id: string, input: { title?: string }) {
    await assertManager(actor);
    const position = await Position.findByPk(id);
    if (!position) throw notFound("Position not found");
    if (input.title !== undefined) position.title = input.title.trim();
    await position.save();
    return serialize(position);
  },

  // Hands the role address to someone new; its mail now reaches the same inboxes as their own address.
  async assign(actor: Actor, id: string, holderId: string | null) {
    await assertManager(actor);
    const position = await Position.findByPk(id);
    if (!position) throw notFound("Position not found");
    let routing: RoutingMove = "not_configured";
    if (holderId) {
      const holder = await User.findByPk(holderId, { attributes: ["id", "email", "status"] });
      if (!holder || holder.status !== "active") throw badRequest("Pick an active staff member");
      routing = await forwardRoleAddress(position.email, holder.email);
    }
    position.holderId = holderId;
    await position.save();
    return { position: await serialize(position), routing };
  },

  async remove(actor: Actor, id: string) {
    await assertManager(actor);
    const position = await Position.findByPk(id);
    if (!position) throw notFound("Position not found");
    await position.destroy();
  },
};
