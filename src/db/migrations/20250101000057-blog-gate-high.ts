import type { Migration } from "../umzug";

// The automated review used to hold back a post for any finding at all, so posts rarely reached a
// publisher. Only high and critical findings block now; the rest are shown as suggestions.
export const up: Migration = async ({ context: qi }) => {
  await qi.sequelize.query(`ALTER TABLE blog_channels ALTER COLUMN ai_gate_severity SET DEFAULT 'high'`);
  await qi.sequelize.query(`UPDATE blog_channels SET ai_gate_severity = 'high', updated_at = now() WHERE ai_gate_severity IN ('low', 'medium')`);
};

export const down: Migration = async ({ context: qi }) => {
  await qi.sequelize.query(`ALTER TABLE blog_channels ALTER COLUMN ai_gate_severity SET DEFAULT 'low'`);
};
