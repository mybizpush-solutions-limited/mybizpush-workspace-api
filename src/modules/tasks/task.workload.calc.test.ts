import { strict as assert } from "node:assert";
import { test } from "node:test";
import { dueNear, levelFor, MAX_DUE_NEAR, nextFreeDay, type OpenTask } from "./task.workload.calc";

const at = (iso: string) => new Date(`${iso}T15:00:00Z`);
const task = (id: string, due: string | null): OpenTask => ({ id, title: id, dueDate: due ? at(due) : null, priority: "medium" });

test("counts tasks due within a day either side", () => {
  const open = [task("a", "2026-12-02"), task("b", "2026-12-03"), task("c", "2026-12-06"), task("d", null)];
  assert.deepEqual(dueNear(open, at("2026-12-03")).map((t) => t.id), ["a", "b"]);
});

test("flags overload at the daily limit", () => {
  assert.equal(levelFor(3, MAX_DUE_NEAR), "overloaded");
  assert.equal(levelFor(3, MAX_DUE_NEAR - 1), "busy");
  assert.equal(levelFor(1, 0), "ok");
  assert.equal(levelFor(20, 0), "busy");
});

test("suggests the next working day with room, skipping weekends", () => {
  // Thursday 3 Dec and Friday 4 Dec are full; Monday 7 Dec is the next working day with room.
  const open = [task("a", "2026-12-03"), task("b", "2026-12-03"), task("c", "2026-12-04"), task("d", "2026-12-04")];
  const next = nextFreeDay(open, at("2026-12-03"));
  assert.equal(next?.toISOString().slice(0, 10), "2026-12-07");
});
