/**
 * Seeds the real MyBizPush setup: staff, positions, departments, products, job
 * titles and access roles. No sample work, chat or history. Safe to run again.
 * New accounts get a random password; staff set their own with Forgot password.
 *
 * Run with: npm run seed
 */
import { sequelize } from "./sequelize";
import { Department, Position, Product, User } from "../models";
import { invalidateAccess } from "../modules/access/engine";
import { SeedContext } from "./seed/context";
import { PEOPLE } from "./seed/data";
import { seedAccessRoles, seedPeople, seedPositions, seedStructure } from "./seed/org";

async function summary() {
  const [staff, suspended, departments, products, positions] = await Promise.all([
    User.count({ where: { status: "active" } }),
    User.count({ where: { status: "suspended" } }),
    Department.count(),
    Product.count(),
    Position.count(),
  ]);
  console.info(`Active staff ${staff}, suspended ${suspended}, departments ${departments}, products ${products}, positions ${positions}`);
  console.info(`Staff sign in with their email after choosing a password via Forgot password, e.g. ${PEOPLE[0]!.email}`);
}

async function seed() {
  await sequelize.authenticate();
  const ctx = new SeedContext();

  await seedPeople(ctx);
  await seedPositions(ctx);
  await seedStructure(ctx);
  const missingRoles = await seedAccessRoles(ctx);
  if (missingRoles.length) console.warn(`Access roles not found, run migrations first: ${missingRoles.join(", ")}`);

  await invalidateAccess().catch(() => console.warn("Couldn't clear the permission cache; it refreshes on its own shortly"));
  await summary();
  await sequelize.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
