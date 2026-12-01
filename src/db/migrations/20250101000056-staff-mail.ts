import type { Migration } from "../umzug";
import { addRolePermissions, removeRolePermissions } from "../migration-helpers";

const SENDERS = { member: ["mail.send"], chief: ["mail.send"], admin: ["mail.send"], hr_officer: ["mail.send"] };

// Every staff member can email colleagues from the app.
export const up: Migration = async ({ context: qi }) => {
  await addRolePermissions(qi, SENDERS);
};

export const down: Migration = async ({ context: qi }) => {
  await removeRolePermissions(qi, SENDERS);
};
