// Pure workload rules: how many open tasks someone already has due around a date,
// and the nearest working day that would be realistic instead.

export const NEAR_DAYS = 1;
export const MAX_DUE_NEAR = 2;
export const BUSY_OPEN_TASKS = 8;
const LOOKAHEAD_DAYS = 21;

export type OpenTask = { id: string; title: string; dueDate: Date | null; priority: string };
export type WorkloadLevel = "ok" | "busy" | "overloaded";

const DAY_MS = 86_400_000;
const startOfDay = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const isWeekend = (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6;

export function dueNear(tasks: OpenTask[], due: Date, days = NEAR_DAYS) {
  const center = startOfDay(due).getTime();
  return tasks.filter((task) => task.dueDate && Math.abs(startOfDay(task.dueDate).getTime() - center) <= days * DAY_MS);
}

export function levelFor(openCount: number, nearCount: number): WorkloadLevel {
  if (nearCount >= MAX_DUE_NEAR) return "overloaded";
  if (openCount >= BUSY_OPEN_TASKS || nearCount === MAX_DUE_NEAR - 1) return "busy";
  return "ok";
}

export function nextFreeDay(tasks: OpenTask[], from: Date): Date | null {
  for (let offset = 1; offset <= LOOKAHEAD_DAYS; offset++) {
    const day = new Date(startOfDay(from).getTime() + offset * DAY_MS);
    if (isWeekend(day)) continue;
    if (dueNear(tasks, day).length < MAX_DUE_NEAR) return new Date(day.getTime() + (from.getTime() - startOfDay(from).getTime()));
  }
  return null;
}
