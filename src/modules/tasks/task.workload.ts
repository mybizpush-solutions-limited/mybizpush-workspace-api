import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../../db/sequelize";
import { AppError } from "../../lib/errors";
import { CLOSED_TASK_STATUSES, Task, User } from "../../models";
import { dueNear, levelFor, MAX_DUE_NEAR, NEAR_DAYS, nextFreeDay, type OpenTask } from "./task.workload.calc";

export type PersonWorkload = Awaited<ReturnType<typeof workloadFor>>[number];

export async function workloadFor(userIds: string[], due: Date | null, excludeTaskId?: string) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return [];
  const [people, links] = await Promise.all([
    User.findAll({ where: { id: ids }, attributes: ["id", "name"] }),
    sequelize.query<{ userId: string; taskId: string }>(`SELECT user_id AS "userId", task_id AS "taskId" FROM task_assignees WHERE user_id IN (:ids)`, { replacements: { ids }, type: QueryTypes.SELECT }),
  ]);
  const taskIds = [...new Set(links.map((link) => link.taskId))].filter((id) => id !== excludeTaskId);
  const tasks = taskIds.length
    ? await Task.findAll({ where: { id: taskIds, status: { [Op.notIn]: CLOSED_TASK_STATUSES } }, attributes: ["id", "title", "dueDate", "priority"] })
    : [];
  const byId = new Map(tasks.map((task) => [task.id, task]));

  return people.map((person) => {
    const open: OpenTask[] = links
      .filter((link) => link.userId === person.id && byId.has(link.taskId))
      .map((link) => byId.get(link.taskId)!)
      .map((task) => ({ id: task.id, title: task.title, dueDate: task.dueDate ? new Date(task.dueDate) : null, priority: task.priority }));
    const near = due ? dueNear(open, due) : [];
    const level = levelFor(open.length, near.length);
    // The earliest working day they could take this on: the chosen day if it has room, otherwise the next one that does.
    const from = due ?? new Date();
    const free = dueNear(open, from).length < MAX_DUE_NEAR ? from : nextFreeDay(open, from);
    return {
      userId: person.id,
      name: person.name,
      openTasks: open.length,
      level,
      dueNear: near.map((task) => ({ id: task.id, title: task.title, dueDate: task.dueDate?.toISOString() ?? null, priority: task.priority })),
      suggestedDueDate: level === "overloaded" ? free?.toISOString() ?? null : null,
      freeFrom: free?.toISOString() ?? null,
    };
  });
}

// Refuses an assignment that would stack too much work on the same days, unless the assigner confirms.
export async function assertRealisticWorkload(input: { assigneeIds?: string[]; dueDate?: string | null; overrideWorkload?: boolean }, excludeTaskId?: string) {
  if (input.overrideWorkload || !input.assigneeIds?.length || !input.dueDate) return;
  const people = await workloadFor(input.assigneeIds, new Date(input.dueDate), excludeTaskId);
  const overloaded = people.filter((person) => person.level === "overloaded");
  if (!overloaded.length) return;
  const names = overloaded.map((person) => person.name).join(", ");
  throw new AppError(
    409,
    `${names} already ${overloaded.length === 1 ? "has" : "have"} ${MAX_DUE_NEAR} or more tasks due within ${NEAR_DAYS} day of this date`,
    "workload_conflict",
    { people: overloaded },
  );
}
