import { Router, type Request } from "express";
import { z } from "zod";
import { asyncHandler } from "../../lib/errors";
import { requireAuth } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import { Task, User } from "../../models";
import { taskCreateFields, taskStatusSchema, taskUpdateFields } from "../tasks/tasks.schemas";
import { assertRealisticWorkload } from "../tasks/task.workload";
import { issuesService, tasksService, type makeWorkItemService, type WorkItemCreateInput } from "./workitems.service";

const STATUS = z.enum(["todo", "in_progress", "in_review", "blocked", "done"]);
const PRIORITY = z.enum(["low", "medium", "high", "urgent"]);
const SEVERITY = z.enum(["minor", "major", "critical"]);

// Exported for offline sync (sync.service), which replays the same writes.
export function buildSchemas(withSeverity: boolean) {
  const create = z.object({
    projectId: z.string().uuid(),
    departmentId: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(8000).optional(),
    priority: PRIORITY.optional(),
    assigneeIds: z.array(z.string().uuid()).optional(),
    labelIds: z.array(z.string().uuid()).optional(),
    dueDate: z.string().datetime().optional(),
    ...(withSeverity ? { status: STATUS.optional(), severity: SEVERITY.optional() } : taskCreateFields),
  });
  const update = z.object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(8000).optional(),
    departmentId: z.string().uuid().nullable().optional(),
    priority: PRIORITY.optional(),
    assigneeIds: z.array(z.string().uuid()).optional(),
    labelIds: z.array(z.string().uuid()).optional(),
    dueDate: z.string().datetime().nullable().optional(),
    ...(withSeverity ? { severity: SEVERITY.optional() } : taskUpdateFields),
  });
  return { create, update };
}

export const statusSchema = z.object({ status: STATUS });
const feedbackRequestSchema = z.object({ fromUserId: z.string().uuid() });
const feedbackProvideSchema = z.object({ body: z.string().trim().min(1).max(8000) });
const prSchema = z.object({
  number: z.number().int().positive(),
  title: z.string().trim().min(1).max(300),
  url: z.string().url(),
  status: z.enum(["open", "merged", "closed", "draft"]).optional(),
});
const docSchema = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.string().url(),
});

const isMobile = (req: Request) => req.get("x-client")?.toLowerCase() === "mobile";

// For an edit, the check uses whatever the edit leaves in place: new assignees with the old date, or the reverse.
async function workloadAfterEdit(taskId: string, body: { assigneeIds?: string[]; dueDate?: string | null; overrideWorkload?: boolean }) {
  if (body.assigneeIds === undefined && body.dueDate === undefined) return;
  const task = await Task.findByPk(taskId, { attributes: ["id", "dueDate"], include: [{ model: User, as: "assignees", attributes: ["id"], through: { attributes: [] } }] });
  if (!task) return;
  const assigneeIds = body.assigneeIds ?? ((task.get("assignees") as User[] | undefined) ?? []).map((u) => u.id);
  const dueDate = body.dueDate !== undefined ? body.dueDate : task.dueDate ? new Date(task.dueDate).toISOString() : null;
  await assertRealisticWorkload({ assigneeIds, dueDate, overrideWorkload: body.overrideWorkload }, taskId);
}

// One router shape for both tasks and issues.
function makeWorkItemRouter(service: ReturnType<typeof makeWorkItemService>, withSeverity: boolean) {
  const router = Router();
  const { create, update } = buildSchemas(withSeverity);
  router.use(requireAuth);

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const projectId = typeof req.query.projectId === "string" ? req.query.projectId : undefined;
      const departmentId = typeof req.query.departmentId === "string" ? req.query.departmentId : undefined;
      res.json({ items: await service.list(req.auth!.sub, { projectId, departmentId }) });
    }),
  );

  router.get("/:id", asyncHandler(async (req, res) => {
    res.json({ item: await service.view(req.params.id!, req.auth!.sub) });
  }));

  router.post("/", validateBody(create), asyncHandler(async (req, res) => {
    if (!withSeverity) await assertRealisticWorkload(req.body);
    res.status(201).json({ item: await service.create(req.body as WorkItemCreateInput, req.auth!.sub, { strict: isMobile(req) }) });
  }));

  router.patch("/:id", validateBody(update), asyncHandler(async (req, res) => {
    if (!withSeverity) await workloadAfterEdit(req.params.id!, req.body);
    res.json({ item: await service.update(req.params.id!, req.body, req.auth!.sub, { strict: isMobile(req) }) });
  }));

  router.post("/:id/status", validateBody(withSeverity ? statusSchema : taskStatusSchema), asyncHandler(async (req, res) => {
    const { status, note, blockedReason } = req.body;
    res.json({ item: await service.setStatus(req.params.id!, status, req.auth!.sub, { note, blockedReason }) });
  }));

  router.post("/:id/feedback/request", validateBody(feedbackRequestSchema), asyncHandler(async (req, res) => {
    res.json({ item: await service.requestFeedback(req.params.id!, req.body.fromUserId, req.auth!.sub) });
  }));

  router.post("/:id/feedback/provide", validateBody(feedbackProvideSchema), asyncHandler(async (req, res) => {
    res.json({ item: await service.provideFeedback(req.params.id!, req.auth!.sub, req.body.body) });
  }));

  router.post("/:id/pull-requests", validateBody(prSchema), asyncHandler(async (req, res) => {
    res.json({ item: await service.linkPullRequest(req.params.id!, req.body, req.auth!.sub) });
  }));

  // Re-fetch live CI/review state for the item's linked PRs (manual/auto refresh).
  router.post("/:id/pull-requests/refresh", asyncHandler(async (req, res) => {
    res.json({ item: await service.refreshPullRequests(req.params.id!, req.auth!.sub) });
  }));

  router.post("/:id/docs", validateBody(docSchema), asyncHandler(async (req, res) => {
    res.json({ item: await service.linkDoc(req.params.id!, req.body, req.auth!.sub) });
  }));

  router.delete("/:id/docs/:docId", asyncHandler(async (req, res) => {
    res.json({ item: await service.unlinkDoc(req.params.id!, req.params.docId!, req.auth!.sub) });
  }));

  return router;
}

export const tasksRouter = makeWorkItemRouter(tasksService, false);
export const issuesRouter = makeWorkItemRouter(issuesService, true);
