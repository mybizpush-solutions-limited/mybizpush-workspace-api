import { DataTypes } from "sequelize";
import type { Migration } from "../umzug";

// Archiving a chat hides it from that person's list only, like WhatsApp.
export const up: Migration = async ({ context: qi }) => {
  const members = await qi.describeTable("conversation_members");
  if (!members.archived_at) await qi.addColumn("conversation_members", "archived_at", { type: DataTypes.DATE, allowNull: true });
};

export const down: Migration = async ({ context: qi }) => {
  await qi.removeColumn("conversation_members", "archived_at");
};
