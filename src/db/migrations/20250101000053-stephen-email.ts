import type { Migration } from "../umzug";

// Stephen's address is stephen.ekele@, not steven.ekele@. Renames the account (password and history kept)
// if an earlier deploy created it under the old spelling and the new one isn't taken.
export const up: Migration = async ({ context: qi }) => {
  await qi.sequelize.query(
    `UPDATE users SET email = 'stephen.ekele@mybizpush.com', name = 'Stephen Ekele', updated_at = now()
      WHERE lower(email) = 'steven.ekele@mybizpush.com'
        AND NOT EXISTS (SELECT 1 FROM users WHERE lower(email) = 'stephen.ekele@mybizpush.com')`,
  );
};

export const down: Migration = async () => {
  // The old spelling was a mistake; nothing to restore.
};
