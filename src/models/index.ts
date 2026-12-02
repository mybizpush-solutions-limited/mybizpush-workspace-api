import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../db/sequelize";
import { TASK_STATUSES, type TaskStatus } from "./task-status";
import { MeetingAttendee, type MeetingScope, type MeetingStatus, type MeetingType } from "./calendar";
import { AttendanceRecord, Office, WORK_MODES, type WorkMode } from "./attendance";

export * from "./task-status";
export * from "./chat";
export * from "./calendar";
export * from "./performance";
export * from "./marketing";
export * from "./integrations";
export * from "./account";
export * from "./attendance";
export * from "./profileChanges";
export * from "./positions";

// Domain enums (kept in sync with ui/src/types/index.ts).
export const ACCESS_LEVELS = ["member", "admin", "chief", "executive_admin"] as const;
// "Org managers" (chief or executive admin) may manage departments, projects and
// schedule meetings. Promoting access levels and deleting members stay exec-only.
export function isOrgManager(level: string): boolean {
  return level === "chief" || level === "executive_admin";
}
export const WORK_STATUSES = ["todo", "in_progress", "in_review", "blocked", "done"] as const;
export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const ITEM_TYPES = ["task", "issue"] as const;
// Anything comments, attachments, activity and notifications can hang off.
// ITEM_TYPES (work items) stay the narrower set used by PRs, docs and GitHub
// links. New record types arrive with their modules (API-CHANGES A008).
export const RECORD_TYPES = [
  ...ITEM_TYPES,
  "meeting",
  "announcement",
  "query",
  "content",
  "campaign",
  "conversation",
  "message",
  "appraisal",
  "target",
  "project",
  "product",
  "profile_change",
] as const;
export const ISSUE_SEVERITIES = ["minor", "major", "critical"] as const;
export const ACTIVITY_KINDS = [
  "created", "status_changed", "assigned", "commented",
  "feedback_requested", "feedback_provided", "pr_linked",
  "submitted", "reviewed", "dependency_changed",
] as const;
export const NOTIFICATION_KINDS = [
  "assigned", "mentioned", "feedback_requested", "status_changed", "commented",
  "submitted", "approved", "rejected", "revision_requested", "reviewer_assigned", "blocked", "deadline",
  "message", "announcement", "meeting", "query", "target", "appraisal", "campaign", "content", "integration_failure",
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];
export const PR_STATUSES = ["open", "merged", "closed", "draft"] as const;
export const DIGEST_FREQUENCIES = ["off", "daily", "weekly"] as const;
// Selectable team roles (kept in sync with ui/src/types/index.ts `Role`).
export const ROLES = [
  "Frontend", "Backend", "DevOps", "SMM", "Marketer", "Graphics Designer", "UI/UX Designer",
  "Video Editor", "CEO", "CTO", "CIO", "CSO", "CMO", "COO",
] as const;

export type AccessLevel = (typeof ACCESS_LEVELS)[number];
export const EMPLOYMENT_STATUSES = ["active", "on_leave", "contract", "probation"] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];
export const ACCOUNT_STATUSES = ["active", "suspended"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type WorkStatus = (typeof WORK_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ItemType = (typeof ITEM_TYPES)[number];
export type RecordType = (typeof RECORD_TYPES)[number];

// ---- User -----------------------------------------------------------------
export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare email: string;
  // Optional second @domain address (e.g. an executive's role email). Either
  // email can be used to sign in; both are shown on the profile.
  declare secondaryEmail: CreationOptional<string | null>;
  declare passwordHash: string;
  declare avatarColor: CreationOptional<string>;
  declare avatarUrl: CreationOptional<string | null>;
  declare accessLevel: CreationOptional<AccessLevel>;
  declare roles: CreationOptional<string[]>;
  declare onboarded: CreationOptional<boolean>;
  // Cosmetic golden "Chief" badge — auto for the chief access level, but can be
  // granted independently to any user by an executive admin.
  declare chiefBadge: CreationOptional<boolean>;
  // Staff administration (A106).
  declare phone: CreationOptional<string | null>;
  declare employeeId: CreationOptional<string | null>;
  declare employmentStatus: CreationOptional<EmploymentStatus>;
  // Onsite and hybrid staff check in at an office by QR code; remote staff don't.
  declare workMode: CreationOptional<WorkMode>;
  declare status: CreationOptional<AccountStatus>;
  declare suspendedAt: CreationOptional<Date | null>;
  declare suspendedReason: CreationOptional<string | null>;
  declare dateJoined: CreationOptional<string | null>;
  declare reportsToId: CreationOptional<string | null>;
  // False until a sign-in proves the password meets the 12-character policy —
  // bcrypt can't be inspected, so it can only be judged from the plaintext.
  declare passwordMeetsPolicy: CreationOptional<boolean>;
  // Authenticator-app MFA. The secret is AES-GCM encrypted (lib/crypto) and
  // only set once enrollment starts; totpEnabled flips when a code confirms it.
  declare totpSecretEncrypted: CreationOptional<string | null>;
  declare totpEnabled: CreationOptional<boolean>;
  declare totpConfirmedAt: CreationOptional<Date | null>;
  // Last accepted 30s step (replay guard). BIGINT comes back from pg as a string.
  declare totpLastStep: CreationOptional<string>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
User.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    secondaryEmail: { type: DataTypes.STRING, allowNull: true, unique: true },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    avatarColor: { type: DataTypes.STRING, allowNull: false, defaultValue: "#960095" },
    avatarUrl: { type: DataTypes.STRING, allowNull: true },
    accessLevel: { type: DataTypes.ENUM(...ACCESS_LEVELS), allowNull: false, defaultValue: "member" },
    roles: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
    onboarded: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    chiefBadge: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    phone: { type: DataTypes.STRING(32), allowNull: true },
    employeeId: { type: DataTypes.STRING(40), allowNull: true, unique: true },
    employmentStatus: { type: DataTypes.ENUM(...EMPLOYMENT_STATUSES), allowNull: false, defaultValue: "active" },
    workMode: { type: DataTypes.ENUM(...WORK_MODES), allowNull: false, defaultValue: "onsite" },
    status: { type: DataTypes.ENUM(...ACCOUNT_STATUSES), allowNull: false, defaultValue: "active" },
    suspendedAt: { type: DataTypes.DATE, allowNull: true },
    suspendedReason: { type: DataTypes.STRING(240), allowNull: true },
    dateJoined: { type: DataTypes.DATEONLY, allowNull: true },
    passwordMeetsPolicy: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    totpSecretEncrypted: { type: DataTypes.TEXT, allowNull: true },
    totpEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    totpConfirmedAt: { type: DataTypes.DATE, allowNull: true },
    totpLastStep: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    reportsToId: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "users" },
);

// ---- MfaRecoveryCode -------------------------------------------------------
// One-time codes for signing in without the authenticator app. Only bcrypt
// hashes are stored; the plaintext is shown once, at generation.
export class MfaRecoveryCode extends Model<
  InferAttributes<MfaRecoveryCode>,
  InferCreationAttributes<MfaRecoveryCode>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare codeHash: string;
  declare usedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
MfaRecoveryCode.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    codeHash: { type: DataTypes.STRING, allowNull: false },
    usedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "mfa_recovery_codes" },
);

// ---- Department -----------------------------------------------------------
export class Department extends Model<InferAttributes<Department>, InferCreationAttributes<Department>> {
  declare id: CreationOptional<string>;
  declare slug: string;
  declare name: string;
  declare description: CreationOptional<string>;
  declare headId: CreationOptional<string | null>;
  declare avatarUrl: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Department.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    headId: { type: DataTypes.UUID, allowNull: true },
    avatarUrl: { type: DataTypes.STRING, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "departments" },
);

// ---- DepartmentJoinRequest (request → approve/reject by head/exec admin) ----
export const JOIN_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export class DepartmentJoinRequest extends Model<
  InferAttributes<DepartmentJoinRequest>,
  InferCreationAttributes<DepartmentJoinRequest>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare departmentId: string;
  declare status: CreationOptional<(typeof JOIN_REQUEST_STATUSES)[number]>;
  declare decidedBy: CreationOptional<string | null>;
  declare decidedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}
DepartmentJoinRequest.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    departmentId: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.ENUM(...JOIN_REQUEST_STATUSES), allowNull: false, defaultValue: "pending" },
    decidedBy: { type: DataTypes.UUID, allowNull: true },
    decidedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "department_join_requests", updatedAt: false },
);

// ---- Project --------------------------------------------------------------
export class Project extends Model<InferAttributes<Project>, InferCreationAttributes<Project>> {
  declare id: CreationOptional<string>;
  // Legacy "home" department. Projects are now independent and worked on by many
  // departments (the project_departments join); kept nullable for back-compat.
  declare departmentId: CreationOptional<string | null>;
  declare name: string;
  declare description: CreationOptional<string>;
  // What the project is built with, e.g. "Node.js + TypeScript (Express,
  // Sequelize, Postgres)". Surfaced to the AI so briefs target the real stack.
  declare techStack: CreationOptional<string>;
  declare managerId: CreationOptional<string | null>;
  // The product this project belongs to (A101); null until linked.
  declare productId: CreationOptional<string | null>;
  declare progress: CreationOptional<number>;
  declare avatarUrl: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Project.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    techStack: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    managerId: { type: DataTypes.UUID, allowNull: true },
    productId: { type: DataTypes.UUID, allowNull: true },
    progress: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0, max: 100 } },
    avatarUrl: { type: DataTypes.STRING, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "projects" },
);

// ---- Label ----------------------------------------------------------------
export class Label extends Model<InferAttributes<Label>, InferCreationAttributes<Label>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare color: string;
}
Label.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    color: { type: DataTypes.STRING, allowNull: false },
  },
  { sequelize, tableName: "labels", timestamps: false },
);

// ---- Task -----------------------------------------------------------------
export class Task extends Model<InferAttributes<Task>, InferCreationAttributes<Task>> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare departmentId: CreationOptional<string | null>; // which department "lane"
  declare title: string;
  declare description: CreationOptional<string>;
  declare status: CreationOptional<TaskStatus>;
  declare priority: CreationOptional<Priority>;
  declare reporterId: CreationOptional<string | null>;
  declare dueDate: CreationOptional<Date | null>;
  declare feedbackAwaitingFrom: CreationOptional<string | null>;
  declare feedbackRequestedBy: CreationOptional<string | null>;
  declare feedbackRequestedAt: CreationOptional<Date | null>;
  // Task workflow (A201, A202).
  declare reviewerId: CreationOptional<string | null>;
  declare productId: CreationOptional<string | null>;
  declare teamId: CreationOptional<string | null>;
  declare startDate: CreationOptional<Date | null>;
  declare expectedDeliverable: CreationOptional<string>;
  declare templateId: CreationOptional<string | null>;
  declare blockedReason: CreationOptional<string | null>;
  declare revisionCount: CreationOptional<number>;
  declare submittedAt: CreationOptional<Date | null>;
  declare reviewedAt: CreationOptional<Date | null>;
  declare completedAt: CreationOptional<Date | null>;
  declare sourceType: CreationOptional<string | null>;
  declare sourceId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Task.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    status: { type: DataTypes.ENUM(...TASK_STATUSES), allowNull: false, defaultValue: "todo" },
    priority: { type: DataTypes.ENUM(...PRIORITIES), allowNull: false, defaultValue: "medium" },
    reporterId: { type: DataTypes.UUID, allowNull: true },
    dueDate: { type: DataTypes.DATE, allowNull: true },
    feedbackAwaitingFrom: { type: DataTypes.UUID, allowNull: true },
    feedbackRequestedBy: { type: DataTypes.UUID, allowNull: true },
    feedbackRequestedAt: { type: DataTypes.DATE, allowNull: true },
    reviewerId: { type: DataTypes.UUID, allowNull: true },
    productId: { type: DataTypes.UUID, allowNull: true },
    teamId: { type: DataTypes.UUID, allowNull: true },
    startDate: { type: DataTypes.DATE, allowNull: true },
    expectedDeliverable: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    templateId: { type: DataTypes.UUID, allowNull: true },
    blockedReason: { type: DataTypes.STRING(500), allowNull: true },
    revisionCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    submittedAt: { type: DataTypes.DATE, allowNull: true },
    reviewedAt: { type: DataTypes.DATE, allowNull: true },
    completedAt: { type: DataTypes.DATE, allowNull: true },
    sourceType: { type: DataTypes.STRING(30), allowNull: true },
    sourceId: { type: DataTypes.STRING(80), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "tasks" },
);

// ---- Issue ----------------------------------------------------------------
export class Issue extends Model<InferAttributes<Issue>, InferCreationAttributes<Issue>> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare departmentId: CreationOptional<string | null>; // which department "lane"
  declare title: string;
  declare description: CreationOptional<string>;
  declare status: CreationOptional<WorkStatus>;
  declare priority: CreationOptional<Priority>;
  declare severity: CreationOptional<(typeof ISSUE_SEVERITIES)[number] | null>;
  declare reporterId: CreationOptional<string | null>;
  declare dueDate: CreationOptional<Date | null>;
  declare feedbackAwaitingFrom: CreationOptional<string | null>;
  declare feedbackRequestedBy: CreationOptional<string | null>;
  declare feedbackRequestedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Issue.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    status: { type: DataTypes.ENUM(...WORK_STATUSES), allowNull: false, defaultValue: "todo" },
    priority: { type: DataTypes.ENUM(...PRIORITIES), allowNull: false, defaultValue: "medium" },
    severity: { type: DataTypes.ENUM(...ISSUE_SEVERITIES), allowNull: true },
    reporterId: { type: DataTypes.UUID, allowNull: true },
    dueDate: { type: DataTypes.DATE, allowNull: true },
    feedbackAwaitingFrom: { type: DataTypes.UUID, allowNull: true },
    feedbackRequestedBy: { type: DataTypes.UUID, allowNull: true },
    feedbackRequestedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "issues" },
);

// ---- Comment --------------------------------------------------------------
export class Comment extends Model<InferAttributes<Comment>, InferCreationAttributes<Comment>> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: RecordType;
  declare authorId: CreationOptional<string | null>;
  declare body: string;
  // Set when this comment is mirrored to/from a GitHub issue comment — used to
  // dedupe the echo webhook and prevent app↔GitHub comment loops.
  declare githubCommentId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Comment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...RECORD_TYPES), allowNull: false },
    authorId: { type: DataTypes.UUID, allowNull: true },
    body: { type: DataTypes.TEXT, allowNull: false },
    githubCommentId: { type: DataTypes.STRING, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "comments" },
);

// ---- Activity -------------------------------------------------------------
export class Activity extends Model<InferAttributes<Activity>, InferCreationAttributes<Activity>> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: RecordType;
  declare actorId: CreationOptional<string | null>;
  declare kind: (typeof ACTIVITY_KINDS)[number];
  declare data: CreationOptional<Record<string, unknown> | null>;
  declare createdAt: CreationOptional<Date>;
}
Activity.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...RECORD_TYPES), allowNull: false },
    actorId: { type: DataTypes.UUID, allowNull: true },
    kind: { type: DataTypes.ENUM(...ACTIVITY_KINDS), allowNull: false },
    data: { type: DataTypes.JSONB, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "activity", updatedAt: false },
);

// ---- PullRequest ----------------------------------------------------------
export class PullRequest extends Model<InferAttributes<PullRequest>, InferCreationAttributes<PullRequest>> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: ItemType;
  declare number: number;
  declare title: string;
  declare url: string;
  declare status: CreationOptional<(typeof PR_STATUSES)[number]>;
  declare authorId: CreationOptional<string | null>;
  // Enrichment refreshed on link + via webhooks (check_run / pull_request_review).
  declare checkState: CreationOptional<string | null>;
  declare reviewDecision: CreationOptional<string | null>;
  declare headSha: CreationOptional<string | null>;
}
PullRequest.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...ITEM_TYPES), allowNull: false },
    number: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    url: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.ENUM(...PR_STATUSES), allowNull: false, defaultValue: "open" },
    authorId: { type: DataTypes.UUID, allowNull: true },
    checkState: { type: DataTypes.STRING, allowNull: true },
    reviewDecision: { type: DataTypes.STRING, allowNull: true },
    headSha: { type: DataTypes.STRING, allowNull: true },
  },
  { sequelize, tableName: "pull_requests", timestamps: false },
);

// ---- DocumentationLink ----------------------------------------------------
// A documentation/reference URL linked to a task or issue (Google Doc, Notion,
// spec, design, etc.) — analogous to a linked PR but just a titled link.
export class DocumentationLink extends Model<
  InferAttributes<DocumentationLink>,
  InferCreationAttributes<DocumentationLink>
> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: ItemType;
  declare title: string;
  declare url: string;
  declare addedBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
DocumentationLink.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...ITEM_TYPES), allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    url: { type: DataTypes.STRING, allowNull: false },
    addedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "documentation_links", updatedAt: false },
);

// ---- GithubIssueLink (mirror between an app issue and a GitHub issue) ------
export class GithubIssueLink extends Model<
  InferAttributes<GithubIssueLink>,
  InferCreationAttributes<GithubIssueLink>
> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: ItemType;
  declare owner: string;
  declare repo: string;
  declare fullName: string;
  declare number: number;
  declare url: string;
  declare state: CreationOptional<string>;
  declare createdAt: CreationOptional<Date>;
}
GithubIssueLink.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...ITEM_TYPES), allowNull: false },
    owner: { type: DataTypes.STRING, allowNull: false },
    repo: { type: DataTypes.STRING, allowNull: false },
    fullName: { type: DataTypes.STRING, allowNull: false },
    number: { type: DataTypes.INTEGER, allowNull: false },
    url: { type: DataTypes.STRING, allowNull: false },
    state: { type: DataTypes.STRING, allowNull: false, defaultValue: "open" },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "github_issue_links", updatedAt: false },
);

// ---- Attachment -----------------------------------------------------------
export class Attachment extends Model<InferAttributes<Attachment>, InferCreationAttributes<Attachment>> {
  declare id: CreationOptional<string>;
  declare itemId: string;
  declare itemType: RecordType;
  declare name: string;
  declare size: CreationOptional<number>;
  declare type: CreationOptional<string>;
  declare url: string;
  declare publicId: CreationOptional<string | null>;
  declare uploadedBy: CreationOptional<string | null>;
  // "authenticated" files are only reachable through a signed link (A1003).
  declare delivery: CreationOptional<"upload" | "authenticated">;
  declare resourceType: CreationOptional<string | null>;
  declare format: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
Attachment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...RECORD_TYPES), allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    size: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
    url: { type: DataTypes.STRING, allowNull: false },
    publicId: { type: DataTypes.STRING, allowNull: true },
    uploadedBy: { type: DataTypes.UUID, allowNull: true },
    delivery: { type: DataTypes.STRING(14), allowNull: false, defaultValue: "upload" },
    resourceType: { type: DataTypes.STRING(8), allowNull: true },
    format: { type: DataTypes.STRING(20), allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "attachments", updatedAt: false },
);

// ---- Notification ---------------------------------------------------------
export class Notification extends Model<InferAttributes<Notification>, InferCreationAttributes<Notification>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare kind: (typeof NOTIFICATION_KINDS)[number];
  declare itemId: string;
  declare itemType: RecordType;
  declare fromUserId: CreationOptional<string | null>;
  declare message: string;
  declare data: CreationOptional<Record<string, unknown> | null>;
  declare read: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Notification.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    kind: { type: DataTypes.ENUM(...NOTIFICATION_KINDS), allowNull: false },
    itemId: { type: DataTypes.UUID, allowNull: false },
    itemType: { type: DataTypes.ENUM(...RECORD_TYPES), allowNull: false },
    fromUserId: { type: DataTypes.UUID, allowNull: true },
    message: { type: DataTypes.TEXT, allowNull: false },
    data: { type: DataTypes.JSONB, allowNull: true },
    read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "notifications" },
);

// ---- Meeting --------------------------------------------------------------
// Structured recurrence for a meeting (translated to an iCalendar RRULE for
// Google Calendar). `null` = one-off meeting.
export interface RecurrenceRule {
  freq: "daily" | "weekly" | "monthly";
  interval: number; // every N days/weeks/months (1 = every, 2 = biweekly, …)
  count?: number | null; // end after N occurrences
  until?: string | null; // end on this date (YYYY-MM-DD), exclusive of count
}

export class Meeting extends Model<InferAttributes<Meeting>, InferCreationAttributes<Meeting>> {
  declare id: CreationOptional<string>;
  declare title: string;
  declare description: CreationOptional<string | null>;
  declare organizerId: CreationOptional<string | null>;
  declare startsAt: Date;
  declare endsAt: Date;
  declare meetUrl: string;
  declare googleEventId: CreationOptional<string | null>;
  declare recurrence: CreationOptional<RecurrenceRule | null>;
  // Third-party invitees by email (not app users) — added to the Google invite.
  declare externalEmails: CreationOptional<string[]>;
  declare type: CreationOptional<MeetingType>;
  declare scopeType: CreationOptional<MeetingScope | null>;
  declare scopeId: CreationOptional<string | null>;
  declare status: CreationOptional<MeetingStatus>;
  declare locationType: CreationOptional<"online" | "in_person" | "hybrid">;
  declare location: CreationOptional<string | null>;
  declare hasMeetLink: CreationOptional<boolean>;
  declare agenda: CreationOptional<{ title: string; durationMinutes?: number; ownerId?: string }[]>;
  declare reminderMinutes: CreationOptional<number[]>;
  declare groups: CreationOptional<{ type: string; id: string }[]>;
  declare cancelReason: CreationOptional<string | null>;
  declare cancelledAt: CreationOptional<Date | null>;
  declare syncState: CreationOptional<"not_linked" | "synced" | "conflict">;
  declare googleSnapshot: CreationOptional<{ title: string; startsAt: string; endsAt: string } | null>;
  declare syncConflict: CreationOptional<{ reason: "changed_in_google" | "write_failed"; detectedAt: string; google: { title: string; startsAt: string; endsAt: string } | null } | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Meeting.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    organizerId: { type: DataTypes.UUID, allowNull: true },
    startsAt: { type: DataTypes.DATE, allowNull: false },
    endsAt: { type: DataTypes.DATE, allowNull: false },
    meetUrl: { type: DataTypes.STRING, allowNull: false },
    googleEventId: { type: DataTypes.STRING, allowNull: true },
    recurrence: { type: DataTypes.JSONB, allowNull: true },
    externalEmails: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
    type: { type: DataTypes.STRING(12), allowNull: false, defaultValue: "other" },
    scopeType: { type: DataTypes.STRING(14), allowNull: true },
    scopeId: { type: DataTypes.UUID, allowNull: true },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "scheduled" },
    locationType: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "online" },
    location: { type: DataTypes.STRING(300), allowNull: true },
    hasMeetLink: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    agenda: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    reminderMinutes: { type: DataTypes.ARRAY(DataTypes.INTEGER), allowNull: false, defaultValue: [15] },
    groups: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    cancelReason: { type: DataTypes.STRING(500), allowNull: true },
    cancelledAt: { type: DataTypes.DATE, allowNull: true },
    syncState: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "not_linked" },
    googleSnapshot: { type: DataTypes.JSONB, allowNull: true },
    syncConflict: { type: DataTypes.JSONB, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "meetings" },
);

// ---- ProjectRepo (GitHub repos linked to a project) ------------------------
export class ProjectRepo extends Model<InferAttributes<ProjectRepo>, InferCreationAttributes<ProjectRepo>> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare departmentId: CreationOptional<string | null>; // which department "lane"
  declare owner: string;
  declare repo: string;
  declare fullName: string;
  declare htmlUrl: CreationOptional<string | null>;
  declare description: CreationOptional<string | null>;
  declare isPrivate: CreationOptional<boolean>;
  declare addedBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
ProjectRepo.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    owner: { type: DataTypes.STRING, allowNull: false },
    repo: { type: DataTypes.STRING, allowNull: false },
    fullName: { type: DataTypes.STRING, allowNull: false },
    htmlUrl: { type: DataTypes.STRING, allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    isPrivate: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    addedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "project_repos", updatedAt: false },
);

// ---- GoogleAccount (per-user OAuth tokens) ---------------------------------
export class GoogleAccount extends Model<
  InferAttributes<GoogleAccount>,
  InferCreationAttributes<GoogleAccount>
> {
  declare userId: string;
  declare email: CreationOptional<string | null>;
  declare accessToken: CreationOptional<string | null>;
  declare refreshToken: CreationOptional<string | null>;
  declare scope: CreationOptional<string | null>;
  declare tokenType: CreationOptional<string | null>;
  declare expiryDate: CreationOptional<Date | null>;
  declare gmailRefreshToken: CreationOptional<string | null>; // encrypted
  declare gmailEmail: CreationOptional<string | null>;
  declare gmailScopes: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
GoogleAccount.init(
  {
    userId: { type: DataTypes.UUID, primaryKey: true },
    email: { type: DataTypes.STRING, allowNull: true },
    accessToken: { type: DataTypes.TEXT, allowNull: true },
    refreshToken: { type: DataTypes.TEXT, allowNull: true },
    scope: { type: DataTypes.TEXT, allowNull: true },
    tokenType: { type: DataTypes.STRING, allowNull: true },
    expiryDate: { type: DataTypes.DATE, allowNull: true },
    gmailRefreshToken: { type: DataTypes.TEXT, allowNull: true },
    gmailEmail: { type: DataTypes.STRING, allowNull: true },
    gmailScopes: { type: DataTypes.STRING(500), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "google_accounts" },
);

// ---- GithubAccount (per-user OAuth token + identity) -----------------------
export class GithubAccount extends Model<
  InferAttributes<GithubAccount>,
  InferCreationAttributes<GithubAccount>
> {
  declare userId: string;
  declare githubId: CreationOptional<string | null>;
  declare login: CreationOptional<string | null>;
  declare name: CreationOptional<string | null>;
  declare avatarUrl: CreationOptional<string | null>;
  declare accessToken: CreationOptional<string | null>;
  declare scope: CreationOptional<string | null>;
  declare tokenType: CreationOptional<string | null>;
  declare orgMember: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
GithubAccount.init(
  {
    userId: { type: DataTypes.UUID, primaryKey: true },
    githubId: { type: DataTypes.STRING, allowNull: true },
    login: { type: DataTypes.STRING, allowNull: true },
    name: { type: DataTypes.STRING, allowNull: true },
    avatarUrl: { type: DataTypes.STRING, allowNull: true },
    accessToken: { type: DataTypes.TEXT, allowNull: true },
    scope: { type: DataTypes.TEXT, allowNull: true },
    tokenType: { type: DataTypes.STRING, allowNull: true },
    orgMember: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "github_accounts" },
);

// ---- NotificationPreference -----------------------------------------------
export class NotificationPreference extends Model<
  InferAttributes<NotificationPreference>,
  InferCreationAttributes<NotificationPreference>
> {
  declare userId: string;
  declare meetingReminders: CreationOptional<boolean>;
  declare pendingTasks: CreationOptional<boolean>;
  declare feedbackRequests: CreationOptional<boolean>;
  declare mentions: CreationOptional<boolean>;
  declare events: CreationOptional<boolean>;
  declare digestFrequency: CreationOptional<(typeof DIGEST_FREQUENCIES)[number]>;
  declare quietEnabled: CreationOptional<boolean>;
  declare quietStart: CreationOptional<string>;
  declare quietEnd: CreationOptional<string>;
  declare quietTimezone: CreationOptional<string>;
}
NotificationPreference.init(
  {
    userId: { type: DataTypes.UUID, primaryKey: true },
    meetingReminders: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    pendingTasks: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    feedbackRequests: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    mentions: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    events: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    digestFrequency: { type: DataTypes.ENUM(...DIGEST_FREQUENCIES), allowNull: false, defaultValue: "daily" },
    quietEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    quietStart: { type: DataTypes.STRING(5), allowNull: false, defaultValue: "22:00" },
    quietEnd: { type: DataTypes.STRING(5), allowNull: false, defaultValue: "07:00" },
    quietTimezone: { type: DataTypes.STRING(60), allowNull: false, defaultValue: "Africa/Lagos" },
  },
  { sequelize, tableName: "notification_preferences", timestamps: false },
);

// ---- BlacklistedEmail ------------------------------------------------------
// Emails banned from ever signing up again (set when an exec blacklists a user).
export class BlacklistedEmail extends Model<
  InferAttributes<BlacklistedEmail>,
  InferCreationAttributes<BlacklistedEmail>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare reason: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
BlacklistedEmail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    reason: { type: DataTypes.STRING, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "blacklisted_emails" },
);

// ---- AuditLog --------------------------------------------------------------
// Append-only record of administrative and permission changes. Written through
// lib/audit.ts; never updated or deleted by the application.
export class AuditLog extends Model<InferAttributes<AuditLog>, InferCreationAttributes<AuditLog>> {
  declare id: CreationOptional<string>;
  declare actorId: CreationOptional<string | null>;
  declare action: string;
  declare targetType: string;
  declare targetId: CreationOptional<string | null>;
  declare scopeType: CreationOptional<string | null>;
  declare scopeId: CreationOptional<string | null>;
  declare before: CreationOptional<Record<string, unknown> | null>;
  declare after: CreationOptional<Record<string, unknown> | null>;
  declare ip: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
AuditLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    actorId: { type: DataTypes.UUID, allowNull: true },
    action: { type: DataTypes.STRING(80), allowNull: false },
    targetType: { type: DataTypes.STRING(40), allowNull: false },
    targetId: { type: DataTypes.STRING(80), allowNull: true },
    scopeType: { type: DataTypes.STRING(20), allowNull: true },
    scopeId: { type: DataTypes.STRING(80), allowNull: true },
    before: { type: DataTypes.JSONB, allowNull: true },
    after: { type: DataTypes.JSONB, allowNull: true },
    ip: { type: DataTypes.STRING, allowNull: true },
    userAgent: { type: DataTypes.STRING(400), allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "audit_logs", updatedAt: false },
);

// ---- Product -----------------------------------------------------------------
// The business umbrella (A101): people, projects, marketing, content, social.
export const PRODUCT_STAGES = ["in_development", "live", "paused"] as const;
export type ProductStage = (typeof PRODUCT_STAGES)[number];

export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare description: CreationOptional<string>;
  declare logoUrl: CreationOptional<string | null>;
  declare tint: CreationOptional<string | null>;
  declare stage: CreationOptional<ProductStage>;
  declare ownerId: CreationOptional<string | null>;
  declare senderName: CreationOptional<string | null>;
  declare senderEmail: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Product.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    logoUrl: { type: DataTypes.STRING, allowNull: true },
    tint: { type: DataTypes.STRING(9), allowNull: true },
    stage: { type: DataTypes.ENUM(...PRODUCT_STAGES), allowNull: false, defaultValue: "in_development" },
    ownerId: { type: DataTypes.UUID, allowNull: true },
    senderName: { type: DataTypes.STRING(120), allowNull: true },
    senderEmail: { type: DataTypes.STRING(254), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "products" },
);

export class ProductMember extends Model<InferAttributes<ProductMember>, InferCreationAttributes<ProductMember>> {
  declare productId: string;
  declare userId: string;
  declare title: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
ProductMember.init(
  {
    productId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
    title: { type: DataTypes.STRING(80), allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "product_members", updatedAt: false },
);

// ---- Team --------------------------------------------------------------------
// Cross-department working group (A102).
export class Team extends Model<InferAttributes<Team>, InferCreationAttributes<Team>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare description: CreationOptional<string>;
  declare leadId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Team.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    leadId: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "teams" },
);

// ---- Access control (A103) --------------------------------------------------
export const ACCESS_SCOPES = ["organization", "department", "team", "product", "project"] as const;
export type AccessScope = (typeof ACCESS_SCOPES)[number];

export class AccessRole extends Model<InferAttributes<AccessRole>, InferCreationAttributes<AccessRole>> {
  declare id: CreationOptional<string>;
  declare key: string;
  declare name: string;
  declare description: CreationOptional<string>;
  declare isSystem: CreationOptional<boolean>;
  declare defaultScope: CreationOptional<AccessScope>;
  declare permissions: CreationOptional<string[]>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
AccessRole.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    key: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(80), allowNull: false },
    description: { type: DataTypes.STRING(240), allowNull: false, defaultValue: "" },
    isSystem: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    defaultScope: { type: DataTypes.ENUM(...ACCESS_SCOPES), allowNull: false, defaultValue: "organization" },
    permissions: { type: DataTypes.ARRAY(DataTypes.STRING(60)), allowNull: false, defaultValue: [] },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "access_roles" },
);

export class AccessAssignment extends Model<InferAttributes<AccessAssignment>, InferCreationAttributes<AccessAssignment>> {
  declare id: CreationOptional<string>;
  declare roleId: string;
  declare subjectType: "user" | "department" | "team";
  declare subjectId: string;
  declare scopeType: AccessScope;
  declare scopeId: CreationOptional<string | null>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
AccessAssignment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    roleId: { type: DataTypes.UUID, allowNull: false },
    subjectType: { type: DataTypes.ENUM("user", "department", "team"), allowNull: false },
    subjectId: { type: DataTypes.UUID, allowNull: false },
    scopeType: { type: DataTypes.ENUM(...ACCESS_SCOPES), allowNull: false },
    scopeId: { type: DataTypes.UUID, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "access_assignments", updatedAt: false },
);

export class AccessOverride extends Model<InferAttributes<AccessOverride>, InferCreationAttributes<AccessOverride>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare permission: string;
  declare effect: "grant" | "deny";
  declare scopeType: AccessScope;
  declare scopeId: CreationOptional<string | null>;
  declare reason: CreationOptional<string | null>;
  declare expiresAt: CreationOptional<Date | null>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
AccessOverride.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    permission: { type: DataTypes.STRING(60), allowNull: false },
    effect: { type: DataTypes.ENUM("grant", "deny"), allowNull: false },
    scopeType: { type: DataTypes.ENUM(...ACCESS_SCOPES), allowNull: false },
    scopeId: { type: DataTypes.UUID, allowNull: true },
    reason: { type: DataTypes.STRING(240), allowNull: true },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "access_overrides", updatedAt: false },
);
AccessAssignment.belongsTo(AccessRole, { as: "role", foreignKey: "roleId" });

// ---- Invitation ----------------------------------------------------------------
// A pending invite to join the workspace (A106). Only a hash of the token is
// stored; the link in the email carries the raw token.
export class Invitation extends Model<InferAttributes<Invitation>, InferCreationAttributes<Invitation>> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare name: CreationOptional<string | null>;
  declare tokenHash: string;
  declare invitedBy: CreationOptional<string | null>;
  declare departmentId: CreationOptional<string | null>;
  declare teamId: CreationOptional<string | null>;
  declare productId: CreationOptional<string | null>;
  declare productTitle: CreationOptional<string | null>;
  declare roleId: CreationOptional<string | null>;
  declare jobTitles: CreationOptional<string[]>;
  declare source: CreationOptional<string>;
  declare expiresAt: Date;
  declare acceptedAt: CreationOptional<Date | null>;
  declare acceptedUserId: CreationOptional<string | null>;
  declare revokedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Invitation.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: true },
    tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    invitedBy: { type: DataTypes.UUID, allowNull: true },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    teamId: { type: DataTypes.UUID, allowNull: true },
    productId: { type: DataTypes.UUID, allowNull: true },
    productTitle: { type: DataTypes.STRING(80), allowNull: true },
    roleId: { type: DataTypes.UUID, allowNull: true },
    jobTitles: { type: DataTypes.ARRAY(DataTypes.STRING(40)), allowNull: false, defaultValue: [] },
    source: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "manual" },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    acceptedAt: { type: DataTypes.DATE, allowNull: true },
    acceptedUserId: { type: DataTypes.UUID, allowNull: true },
    revokedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "invitations" },
);

// ---- LoginEvent ------------------------------------------------------------
// One row per sign-in attempt (success or failure), for the "login history"
// screen and security review. userId is null when the email matched no account.
export const LOGIN_EVENT_KINDS = ["login", "register", "failed"] as const;
export type LoginEventKind = (typeof LOGIN_EVENT_KINDS)[number];

export class LoginEvent extends Model<InferAttributes<LoginEvent>, InferCreationAttributes<LoginEvent>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare email: string;
  declare kind: LoginEventKind;
  declare sessionId: CreationOptional<string | null>;
  declare ip: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare device: CreationOptional<string | null>;
  declare platform: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}
LoginEvent.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: false },
    kind: { type: DataTypes.ENUM(...LOGIN_EVENT_KINDS), allowNull: false },
    sessionId: { type: DataTypes.STRING, allowNull: true },
    ip: { type: DataTypes.STRING, allowNull: true },
    userAgent: { type: DataTypes.STRING(400), allowNull: true },
    device: { type: DataTypes.STRING(120), allowNull: true },
    platform: { type: DataTypes.STRING(20), allowNull: true },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "login_events", updatedAt: false },
);

// ---- DeviceToken -----------------------------------------------------------
// A phone that can receive push notifications for a user (Expo push token).
// A token belongs to whoever last registered it on that device; disabledAt is
// set when Expo reports the app was uninstalled (DeviceNotRegistered).
export const DEVICE_PLATFORMS = ["ios", "android", "web"] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

export class DeviceToken extends Model<InferAttributes<DeviceToken>, InferCreationAttributes<DeviceToken>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare token: string;
  declare platform: DevicePlatform;
  declare deviceName: CreationOptional<string | null>;
  declare appVersion: CreationOptional<string | null>;
  declare lastSeenAt: CreationOptional<Date>;
  declare disabledAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
DeviceToken.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    token: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    platform: { type: DataTypes.ENUM(...DEVICE_PLATFORMS), allowNull: false },
    deviceName: { type: DataTypes.STRING(120), allowNull: true },
    appVersion: { type: DataTypes.STRING(40), allowNull: true },
    lastSeenAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    disabledAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "device_tokens" },
);

// ---- CustomRole ------------------------------------------------------------
// Team roles an executive admin has added beyond the built-in ROLES list. The
// effective role catalog is ROLES + these, and everyone picks from it.
export class CustomRole extends Model<
  InferAttributes<CustomRole>,
  InferCreationAttributes<CustomRole>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
CustomRole.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false, unique: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "custom_roles" },
);

// ---- Analytics -------------------------------------------------------------
// A tracked website. `publicKey` is the only identifier that leaves the server
// (it lives in the snippet's data-site attribute), so it's non-guessable but
// safe to expose.
export class AnalyticsSite extends Model<
  InferAttributes<AnalyticsSite>,
  InferCreationAttributes<AnalyticsSite>
> {
  declare id: CreationOptional<string>;
  declare projectId: CreationOptional<string | null>;
  declare name: string;
  declare domain: string;
  declare publicKey: string;
  declare allowedOrigins: CreationOptional<string[]>;
  // Read-only key that lets another of our apps render this site's numbers
  // without a Dev Space session. Null = sharing off.
  declare shareKey: CreationOptional<string | null>;
  // Branding scraped from the site's homepage so the sites list is scannable.
  // URLs only — the images are loaded straight from the site by the browser.
  declare faviconUrl: CreationOptional<string>;
  declare ogImageUrl: CreationOptional<string>;
  declare siteTitle: CreationOptional<string>;
  declare siteDescription: CreationOptional<string>;
  declare brandingFetchedAt: CreationOptional<Date | null>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
AnalyticsSite.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING, allowNull: false },
    domain: { type: DataTypes.STRING, allowNull: false },
    publicKey: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    allowedOrigins: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
    shareKey: { type: DataTypes.STRING(32), allowNull: true, unique: true },
    faviconUrl: { type: DataTypes.STRING(1000), allowNull: false, defaultValue: "" },
    ogImageUrl: { type: DataTypes.STRING(1000), allowNull: false, defaultValue: "" },
    siteTitle: { type: DataTypes.STRING(300), allowNull: false, defaultValue: "" },
    siteDescription: { type: DataTypes.STRING(600), allowNull: false, defaultValue: "" },
    brandingFetchedAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "analytics_sites" },
);

export const ANALYTICS_EVENT_KINDS = ["pageview", "event"] as const;
export type AnalyticsEventKind = (typeof ANALYTICS_EVENT_KINDS)[number];

// One raw hit. Deliberately denormalised (no joins on the read path) and free of
// personal data — the visitor is a salted daily hash, never an IP or a cookie.
export class AnalyticsEvent extends Model<
  InferAttributes<AnalyticsEvent>,
  InferCreationAttributes<AnalyticsEvent>
> {
  declare id: CreationOptional<string>;
  declare siteId: string;
  declare ts: Date;
  declare kind: CreationOptional<AnalyticsEventKind>;
  declare name: CreationOptional<string>;
  declare path: CreationOptional<string>;
  declare referrerHost: CreationOptional<string>;
  declare referrerPath: CreationOptional<string>;
  declare utmSource: CreationOptional<string>;
  declare utmMedium: CreationOptional<string>;
  declare utmCampaign: CreationOptional<string>;
  declare country: CreationOptional<string>;
  declare deviceType: CreationOptional<string>;
  declare browser: CreationOptional<string>;
  declare os: CreationOptional<string>;
  declare visitorHash: string;
  declare sessionId: CreationOptional<string>;
  declare durationMs: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}
AnalyticsEvent.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    siteId: { type: DataTypes.UUID, allowNull: false },
    ts: { type: DataTypes.DATE, allowNull: false },
    kind: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "pageview" },
    name: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "" },
    path: { type: DataTypes.STRING(512), allowNull: false, defaultValue: "/" },
    referrerHost: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    referrerPath: { type: DataTypes.STRING(512), allowNull: false, defaultValue: "" },
    utmSource: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
    utmMedium: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
    utmCampaign: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
    country: { type: DataTypes.STRING(2), allowNull: false, defaultValue: "" },
    deviceType: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "" },
    browser: { type: DataTypes.STRING(40), allowNull: false, defaultValue: "" },
    os: { type: DataTypes.STRING(40), allowNull: false, defaultValue: "" },
    visitorHash: { type: DataTypes.STRING(64), allowNull: false },
    sessionId: { type: DataTypes.STRING(64), allowNull: false, defaultValue: "" },
    durationMs: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: "analytics_events", updatedAt: false },
);

// Per-day, per-path rollup rebuilt by the analytics cron so dashboards over long
// ranges never scan the raw event log.
export class AnalyticsDaily extends Model<
  InferAttributes<AnalyticsDaily>,
  InferCreationAttributes<AnalyticsDaily>
> {
  declare id: CreationOptional<string>;
  declare siteId: string;
  declare day: string;
  declare path: CreationOptional<string>;
  declare pageviews: CreationOptional<number>;
  declare visitors: CreationOptional<number>;
  declare sessions: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
AnalyticsDaily.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    siteId: { type: DataTypes.UUID, allowNull: false },
    day: { type: DataTypes.DATEONLY, allowNull: false },
    path: { type: DataTypes.STRING(512), allowNull: false, defaultValue: "/" },
    pageviews: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    visitors: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    sessions: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "analytics_daily" },
);

// ---- Blog console ----------------------------------------------------------
// The lowest automated-review severity that stops an author sending a post to a
// publisher. "low" blocks on any finding; "off" lets everything through.
export const BLOG_AI_GATE_SEVERITIES = ["off", "critical", "high", "medium", "low"] as const;
export type BlogAIGateSeverity = (typeof BLOG_AI_GATE_SEVERITIES)[number];

// A project's connection to the blog API that powers its public website. Posts
// themselves are never stored here — the site's own API stays authoritative.
export class BlogChannel extends Model<
  InferAttributes<BlogChannel>,
  InferCreationAttributes<BlogChannel>
> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare name: string;
  declare kind: CreationOptional<string>;
  declare apiBaseUrl: string;
  declare serviceToken: string;
  declare siteUrl: CreationOptional<string>;
  declare aiGateSeverity: CreationOptional<BlogAIGateSeverity>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
BlogChannel.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    kind: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "hyparrow" },
    apiBaseUrl: { type: DataTypes.STRING(500), allowNull: false },
    serviceToken: { type: DataTypes.TEXT, allowNull: false },
    siteUrl: { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
    aiGateSeverity: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "high" },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "blog_channels" },
);

// Who may work on a project's blog. Assignment is restricted to the project
// manager, a head of an involved department, or an executive admin.
export const BLOG_EDITOR_ROLES = ["editor", "publisher"] as const;
export type BlogEditorRole = (typeof BLOG_EDITOR_ROLES)[number];

export class BlogEditor extends Model<
  InferAttributes<BlogEditor>,
  InferCreationAttributes<BlogEditor>
> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare userId: string;
  declare role: CreationOptional<BlogEditorRole>;
  declare assignedBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
BlogEditor.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    role: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "editor" },
    assignedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "blog_editors" },
);

// ---- Managed databases -----------------------------------------------------
export const DB_ENVIRONMENTS = ["development", "staging", "production"] as const;
export type DbEnvironment = (typeof DB_ENVIRONMENTS)[number];

export const DB_STATUSES = ["unknown", "ok", "error"] as const;
export type DbStatus = (typeof DB_STATUSES)[number];

export const BACKUP_STATUSES = ["running", "succeeded", "failed"] as const;
export type BackupStatus = (typeof BACKUP_STATUSES)[number];

export const BACKUP_TRIGGERS = ["manual", "scheduled"] as const;
export type BackupTrigger = (typeof BACKUP_TRIGGERS)[number];

export const BACKUP_STORAGES = ["cloudinary", "local"] as const;
export type BackupStorage = (typeof BACKUP_STORAGES)[number];

export const BACKUP_FREQUENCIES = ["hourly", "daily", "weekly", "monthly"] as const;
export type BackupFrequency = (typeof BACKUP_FREQUENCIES)[number];

// A Postgres database a project depends on. `connectionString` is the only
// secret and is stored encrypted; every other column is a non-secret projection
// of it so the console never has to decrypt just to render a row.
export class ProjectDatabase extends Model<
  InferAttributes<ProjectDatabase>,
  InferCreationAttributes<ProjectDatabase>
> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare name: string;
  declare environment: CreationOptional<DbEnvironment>;
  declare provider: CreationOptional<string>;
  declare connectionString: string;
  declare host: CreationOptional<string>;
  declare port: CreationOptional<number>;
  declare databaseName: CreationOptional<string>;
  declare username: CreationOptional<string>;
  declare sslMode: CreationOptional<string>;
  declare status: CreationOptional<DbStatus>;
  declare lastCheckedAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string>;
  declare sizeBytes: CreationOptional<number>;
  declare tableCount: CreationOptional<number>;
  declare serverVersion: CreationOptional<string>;
  declare retentionCount: CreationOptional<number>;
  declare notes: CreationOptional<string>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
ProjectDatabase.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(160), allowNull: false },
    environment: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "development" },
    provider: { type: DataTypes.STRING(40), allowNull: false, defaultValue: "" },
    connectionString: { type: DataTypes.TEXT, allowNull: false },
    host: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    port: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5432 },
    databaseName: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    username: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    sslMode: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "require" },
    status: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "unknown" },
    lastCheckedAt: { type: DataTypes.DATE, allowNull: true },
    lastError: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    // BIGINT comes back as a string from pg; the services coerce on read.
    sizeBytes: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    tableCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    serverVersion: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "" },
    retentionCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 7 },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "project_databases" },
);

// One dump attempt. Rows are written before the dump starts (status "running")
// so a crash mid-backup is visible rather than silently absent.
export class DatabaseBackup extends Model<
  InferAttributes<DatabaseBackup>,
  InferCreationAttributes<DatabaseBackup>
> {
  declare id: CreationOptional<string>;
  declare databaseId: string;
  declare projectId: string;
  declare status: CreationOptional<BackupStatus>;
  declare trigger: CreationOptional<BackupTrigger>;
  declare format: CreationOptional<string>;
  declare storage: CreationOptional<BackupStorage>;
  declare storageNote: CreationOptional<string>;
  declare fileName: CreationOptional<string>;
  declare fileSizeBytes: CreationOptional<number>;
  declare checksum: CreationOptional<string>;
  declare cloudinaryPublicId: CreationOptional<string>;
  declare cloudinaryFormat: CreationOptional<string>;
  declare localPath: CreationOptional<string>;
  declare startedAt: Date;
  declare finishedAt: CreationOptional<Date | null>;
  declare durationMs: CreationOptional<number>;
  declare error: CreationOptional<string>;
  declare pgDumpVersion: CreationOptional<string>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
DatabaseBackup.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    databaseId: { type: DataTypes.UUID, allowNull: false },
    projectId: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "running" },
    trigger: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "manual" },
    format: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "custom" },
    storage: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "local" },
    storageNote: { type: DataTypes.STRING(300), allowNull: false, defaultValue: "" },
    fileName: { type: DataTypes.STRING(300), allowNull: false, defaultValue: "" },
    fileSizeBytes: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    checksum: { type: DataTypes.STRING(64), allowNull: false, defaultValue: "" },
    cloudinaryPublicId: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    cloudinaryFormat: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "" },
    localPath: { type: DataTypes.STRING(700), allowNull: false, defaultValue: "" },
    startedAt: { type: DataTypes.DATE, allowNull: false },
    finishedAt: { type: DataTypes.DATE, allowNull: true },
    durationMs: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    error: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    pgDumpVersion: { type: DataTypes.STRING(32), allowNull: false, defaultValue: "" },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "database_backups" },
);

// At most one schedule per database. `nextRunAt` is precomputed from the
// frequency + wall-clock fields so the ticker is a single indexed query.
export class DatabaseBackupSchedule extends Model<
  InferAttributes<DatabaseBackupSchedule>,
  InferCreationAttributes<DatabaseBackupSchedule>
> {
  declare id: CreationOptional<string>;
  declare databaseId: string;
  declare enabled: CreationOptional<boolean>;
  declare frequency: CreationOptional<BackupFrequency>;
  declare hour: CreationOptional<number>;
  declare minute: CreationOptional<number>;
  declare dayOfWeek: CreationOptional<number>;
  declare dayOfMonth: CreationOptional<number>;
  declare timezone: CreationOptional<string>;
  declare format: CreationOptional<string>;
  declare storageTarget: CreationOptional<BackupStorage>;
  declare lastRunAt: CreationOptional<Date | null>;
  declare nextRunAt: CreationOptional<Date | null>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
DatabaseBackupSchedule.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    databaseId: { type: DataTypes.UUID, allowNull: false, unique: true },
    enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    frequency: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "daily" },
    hour: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
    minute: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    dayOfWeek: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    dayOfMonth: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: "Africa/Lagos" },
    format: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "custom" },
    storageTarget: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "cloudinary" },
    lastRunAt: { type: DataTypes.DATE, allowNull: true },
    nextRunAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "database_backup_schedules" },
);

// ---- Join (through) models -------------------------------------------------
// Defined explicitly with timestamps:false so they match the migration's
// timestamp-free join tables (the global define() default adds timestamps).
const through = (tableName: string) => sequelize.define(tableName, {}, { tableName, timestamps: false });
const DepartmentMembers = through("department_members");
const ProjectMembers = through("project_members");
const ProjectDepartments = through("project_departments");
const TaskAssignees = through("task_assignees");
const TaskLabels = through("task_labels");
const IssueAssignees = through("issue_assignees");
const IssueLabels = through("issue_labels");
const CommentMentions = through("comment_mentions");

// ---- Associations ---------------------------------------------------------
AttendanceRecord.belongsTo(User, { as: "user", foreignKey: "userId" });
AttendanceRecord.belongsTo(Office, { as: "office", foreignKey: "officeId" });
Department.belongsTo(User, { as: "head", foreignKey: "headId" });
Department.belongsToMany(User, { through: DepartmentMembers, as: "members", foreignKey: "departmentId", otherKey: "userId" });
User.belongsToMany(Department, { through: DepartmentMembers, as: "departments", foreignKey: "userId", otherKey: "departmentId" });
DepartmentJoinRequest.belongsTo(User, { as: "user", foreignKey: "userId" });
DepartmentJoinRequest.belongsTo(Department, { as: "department", foreignKey: "departmentId" });

Project.belongsTo(Department, { foreignKey: "departmentId" });
Department.hasMany(Project, { as: "projects", foreignKey: "departmentId" });
// Many-to-many: the departments working on a project (the "lanes").
Project.belongsToMany(Department, { through: ProjectDepartments, as: "departments", foreignKey: "projectId", otherKey: "departmentId" });
Department.belongsToMany(Project, { through: ProjectDepartments, as: "workingProjects", foreignKey: "departmentId", otherKey: "projectId" });
Project.belongsTo(User, { as: "manager", foreignKey: "managerId" });
Project.belongsToMany(User, { through: ProjectMembers, as: "members", foreignKey: "projectId", otherKey: "userId" });
User.belongsToMany(Project, { through: ProjectMembers, as: "projects", foreignKey: "userId", otherKey: "projectId" });

Task.belongsTo(Project, { foreignKey: "projectId" });
Project.hasMany(Task, { as: "tasks", foreignKey: "projectId" });
Task.belongsTo(User, { as: "reporter", foreignKey: "reporterId" });
Task.belongsToMany(User, { through: TaskAssignees, as: "assignees", foreignKey: "taskId", otherKey: "userId" });
Task.belongsToMany(Label, { through: TaskLabels, as: "labels", foreignKey: "taskId", otherKey: "labelId" });

Issue.belongsTo(Project, { foreignKey: "projectId" });
Project.hasMany(Issue, { as: "issues", foreignKey: "projectId" });
Issue.belongsTo(User, { as: "reporter", foreignKey: "reporterId" });
Issue.belongsToMany(User, { through: IssueAssignees, as: "assignees", foreignKey: "issueId", otherKey: "userId" });
Issue.belongsToMany(Label, { through: IssueLabels, as: "labels", foreignKey: "issueId", otherKey: "labelId" });

// Polymorphic (scoped) — attachments & pull requests hang off either item type.
Task.hasMany(Attachment, { as: "attachments", foreignKey: "itemId", constraints: false, scope: { itemType: "task" } });
Task.hasMany(PullRequest, { as: "pullRequests", foreignKey: "itemId", constraints: false, scope: { itemType: "task" } });
Task.hasOne(GithubIssueLink, { as: "githubIssue", foreignKey: "itemId", constraints: false, scope: { itemType: "task" } });
Issue.hasMany(Attachment, { as: "attachments", foreignKey: "itemId", constraints: false, scope: { itemType: "issue" } });
Issue.hasMany(PullRequest, { as: "pullRequests", foreignKey: "itemId", constraints: false, scope: { itemType: "issue" } });
Issue.hasOne(GithubIssueLink, { as: "githubIssue", foreignKey: "itemId", constraints: false, scope: { itemType: "issue" } });
Task.hasMany(DocumentationLink, { as: "docs", foreignKey: "itemId", constraints: false, scope: { itemType: "task" } });
Issue.hasMany(DocumentationLink, { as: "docs", foreignKey: "itemId", constraints: false, scope: { itemType: "issue" } });

Comment.belongsTo(User, { as: "author", foreignKey: "authorId" });
Comment.belongsToMany(User, { through: CommentMentions, as: "mentions", foreignKey: "commentId", otherKey: "userId" });

Meeting.belongsTo(User, { as: "organizer", foreignKey: "organizerId" });
Meeting.belongsToMany(User, { through: MeetingAttendee, as: "attendees", foreignKey: "meetingId", otherKey: "userId" });

User.hasOne(NotificationPreference, { as: "preferences", foreignKey: "userId" });
NotificationPreference.belongsTo(User, { foreignKey: "userId" });

User.hasOne(GoogleAccount, { as: "googleAccount", foreignKey: "userId" });
GoogleAccount.belongsTo(User, { foreignKey: "userId" });

User.hasOne(GithubAccount, { as: "githubAccount", foreignKey: "userId" });
GithubAccount.belongsTo(User, { foreignKey: "userId" });

Project.hasMany(ProjectRepo, { as: "repos", foreignKey: "projectId" });

// Products and teams (A101, A102).
const TeamMembers = through("team_members");
const TeamProjects = through("team_projects");
Product.belongsTo(User, { as: "owner", foreignKey: "ownerId" });
Product.hasMany(Project, { as: "projects", foreignKey: "productId" });
Project.belongsTo(Product, { as: "product", foreignKey: "productId" });
Product.belongsToMany(User, { through: ProductMember, as: "members", foreignKey: "productId", otherKey: "userId" });
User.belongsToMany(Product, { through: ProductMember, as: "products", foreignKey: "userId", otherKey: "productId" });
Team.belongsTo(User, { as: "lead", foreignKey: "leadId" });
Team.belongsToMany(User, { through: TeamMembers, as: "members", foreignKey: "teamId", otherKey: "userId" });
User.belongsToMany(Team, { through: TeamMembers, as: "teams", foreignKey: "userId", otherKey: "teamId" });
Team.belongsToMany(Project, { through: TeamProjects, as: "projects", foreignKey: "teamId", otherKey: "projectId" });
Project.belongsToMany(Team, { through: TeamProjects, as: "teams", foreignKey: "projectId", otherKey: "teamId" });
ProjectRepo.belongsTo(Project, { foreignKey: "projectId" });

BlogChannel.belongsTo(Project, { as: "project", foreignKey: "projectId" });
Project.hasMany(BlogChannel, { as: "blogChannels", foreignKey: "projectId" });
BlogEditor.belongsTo(User, { as: "user", foreignKey: "userId" });
BlogEditor.belongsTo(Project, { as: "project", foreignKey: "projectId" });

AnalyticsSite.belongsTo(Project, { as: "project", foreignKey: "projectId" });
Project.hasMany(AnalyticsSite, { as: "analyticsSites", foreignKey: "projectId" });
AnalyticsEvent.belongsTo(AnalyticsSite, { as: "site", foreignKey: "siteId" });
AnalyticsDaily.belongsTo(AnalyticsSite, { as: "site", foreignKey: "siteId" });

ProjectDatabase.belongsTo(Project, { as: "project", foreignKey: "projectId" });
Project.hasMany(ProjectDatabase, { as: "databases", foreignKey: "projectId" });
DatabaseBackup.belongsTo(ProjectDatabase, { as: "database", foreignKey: "databaseId" });
ProjectDatabase.hasMany(DatabaseBackup, { as: "backups", foreignKey: "databaseId" });
ProjectDatabase.hasOne(DatabaseBackupSchedule, { as: "schedule", foreignKey: "databaseId" });
DatabaseBackupSchedule.belongsTo(ProjectDatabase, { as: "database", foreignKey: "databaseId" });

Notification.belongsTo(User, { as: "recipient", foreignKey: "userId" });
Notification.belongsTo(User, { as: "fromUser", foreignKey: "fromUserId" });

// ---- Report ----------------------------------------------------------------
// A generated report snapshot (currently the letterheaded staff monthly report
// PDF). The PDF lives in Cloudinary; this row carries metadata/provenance.
export const REPORT_KINDS = ["staff"] as const;
export class Report extends Model<InferAttributes<Report>, InferCreationAttributes<Report>> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare userId: string; // the staff member the report is about
  declare month: string; // "YYYY-MM"
  declare kind: CreationOptional<(typeof REPORT_KINDS)[number]>;
  declare name: string;
  declare type: CreationOptional<string>;
  declare size: CreationOptional<number>;
  declare url: CreationOptional<string>;
  declare publicId: CreationOptional<string>;
  declare generatedById: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Report.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    month: { type: DataTypes.STRING(7), allowNull: false, validate: { is: /^\d{4}-(0[1-9]|1[0-2])$/ } },
    kind: { type: DataTypes.ENUM(...REPORT_KINDS), allowNull: false, defaultValue: "staff" },
    name: { type: DataTypes.STRING(300), allowNull: false },
    type: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "application/pdf" },
    size: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    url: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    publicId: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    generatedById: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "reports" },
);

Report.belongsTo(Project, { as: "project", foreignKey: "projectId" });
Report.belongsTo(User, { as: "staff", foreignKey: "userId" });
Report.belongsTo(User, { as: "generatedBy", foreignKey: "generatedById" });
Project.hasMany(Report, { as: "reports", foreignKey: "projectId" });

// ---- MeetingReport ---------------------------------------------------------
// A generated meeting report PDF (from an uploaded transcript). The PDF lives
// in Cloudinary; this row is the metadata/provenance. Generation is
// asynchronous: the transcript is stored here, processed in the background
// (fire-and-forget + cron sweeper), and `status` tracks the lifecycle.
export const MEETING_REPORT_STATUSES = ["pending", "processing", "done", "failed"] as const;
export type MeetingReportStatus = (typeof MEETING_REPORT_STATUSES)[number];
export class MeetingReport extends Model<
  InferAttributes<MeetingReport>,
  InferCreationAttributes<MeetingReport>
> {
  declare id: CreationOptional<string>;
  declare title: string;
  declare meetingDate: CreationOptional<string>;
  declare name: CreationOptional<string>;
  declare type: CreationOptional<string>;
  declare size: CreationOptional<number>;
  declare url: CreationOptional<string>;
  declare publicId: CreationOptional<string>;
  declare status: CreationOptional<MeetingReportStatus>;
  declare error: CreationOptional<string>;
  declare transcript: CreationOptional<string | null>;
  declare sourceName: CreationOptional<string>;
  declare processedAt: CreationOptional<Date | null>;
  declare generatedById: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
MeetingReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING(300), allowNull: false },
    meetingDate: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
    name: { type: DataTypes.STRING(300), allowNull: false, defaultValue: "" },
    type: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "application/pdf" },
    size: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    url: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    publicId: { type: DataTypes.STRING(400), allowNull: false, defaultValue: "" },
    status: {
      type: DataTypes.ENUM(...MEETING_REPORT_STATUSES),
      allowNull: false,
      defaultValue: "pending",
    },
    error: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    transcript: { type: DataTypes.TEXT, allowNull: true },
    sourceName: { type: DataTypes.STRING(300), allowNull: false, defaultValue: "" },
    processedAt: { type: DataTypes.DATE, allowNull: true },
    generatedById: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "meeting_reports" },
);

MeetingReport.belongsTo(User, { as: "generatedBy", foreignKey: "generatedById" });

// ---- ProjectCommit ---------------------------------------------------------
// GitHub commits synced from a project's linked repos, with the author matched
// to a workspace user where possible (see github/commits.sync.service).
export class ProjectCommit extends Model<
  InferAttributes<ProjectCommit>,
  InferCreationAttributes<ProjectCommit>
> {
  declare id: CreationOptional<string>;
  declare projectId: string;
  declare repoFullName: string;
  declare sha: string;
  declare message: CreationOptional<string>;
  declare body: CreationOptional<string>;
  declare url: CreationOptional<string>;
  declare authorName: CreationOptional<string>;
  declare authorLogin: CreationOptional<string>;
  declare authorEmail: CreationOptional<string>;
  declare authorUserId: CreationOptional<string | null>;
  declare committedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
ProjectCommit.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false },
    repoFullName: { type: DataTypes.STRING(300), allowNull: false },
    sha: { type: DataTypes.STRING(40), allowNull: false },
    message: { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
    body: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    url: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    authorName: { type: DataTypes.STRING(200), allowNull: false, defaultValue: "" },
    authorLogin: { type: DataTypes.STRING(200), allowNull: false, defaultValue: "" },
    authorEmail: { type: DataTypes.STRING(320), allowNull: false, defaultValue: "" },
    authorUserId: { type: DataTypes.UUID, allowNull: true },
    committedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: "project_commits",
    updatedAt: false,
    // The composite unique index (repo_full_name, sha) lives in the migration;
    // commit upserts pre-filter existing shas rather than relying on it.
  },
);

ProjectCommit.belongsTo(User, { as: "author", foreignKey: "authorUserId" });
ProjectCommit.belongsTo(Project, { as: "project", foreignKey: "projectId" });
Project.hasMany(ProjectCommit, { as: "commits", foreignKey: "projectId" });

// ---- Task workflow (A202, A203, A204) --------------------------------------
export class TaskTemplate extends Model<InferAttributes<TaskTemplate>, InferCreationAttributes<TaskTemplate>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare title: CreationOptional<string>;
  declare description: CreationOptional<string>;
  declare expectedDeliverable: CreationOptional<string>;
  declare priority: CreationOptional<Priority | null>;
  declare productId: CreationOptional<string | null>;
  declare projectId: CreationOptional<string | null>;
  declare departmentId: CreationOptional<string | null>;
  declare reviewerId: CreationOptional<string | null>;
  declare defaultDueDays: CreationOptional<number | null>;
  declare checklist: CreationOptional<string[]>;
  declare labelIds: CreationOptional<string[]>;
  declare createdBy: CreationOptional<string | null>;
  declare archivedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
TaskTemplate.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    expectedDeliverable: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    priority: { type: DataTypes.STRING(10), allowNull: true },
    productId: { type: DataTypes.UUID, allowNull: true },
    projectId: { type: DataTypes.UUID, allowNull: true },
    departmentId: { type: DataTypes.UUID, allowNull: true },
    reviewerId: { type: DataTypes.UUID, allowNull: true },
    defaultDueDays: { type: DataTypes.INTEGER, allowNull: true },
    checklist: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    labelIds: { type: DataTypes.ARRAY(DataTypes.UUID), allowNull: false, defaultValue: [] },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    archivedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "task_templates" },
);

export class TaskGroupAssignment extends Model<InferAttributes<TaskGroupAssignment>, InferCreationAttributes<TaskGroupAssignment>> {
  declare id: CreationOptional<string>;
  declare taskId: string;
  declare groupType: string;
  declare groupId: string;
  declare userIds: CreationOptional<string[]>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
TaskGroupAssignment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    taskId: { type: DataTypes.UUID, allowNull: false },
    groupType: { type: DataTypes.STRING(12), allowNull: false },
    groupId: { type: DataTypes.UUID, allowNull: false },
    userIds: { type: DataTypes.ARRAY(DataTypes.UUID), allowNull: false, defaultValue: [] },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "task_group_assignments" },
);

export const SUBMISSION_STATUSES = ["pending", "approved", "rejected", "revision_required", "withdrawn"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export class TaskSubmission extends Model<InferAttributes<TaskSubmission>, InferCreationAttributes<TaskSubmission>> {
  declare id: CreationOptional<string>;
  declare taskId: string;
  declare round: CreationOptional<number>;
  declare submittedBy: CreationOptional<string | null>;
  declare reviewerId: CreationOptional<string | null>;
  declare notes: CreationOptional<string>;
  declare links: CreationOptional<{ title?: string; url: string }[]>;
  declare evidence: CreationOptional<{ label: string; done: boolean }[]>;
  declare attachmentIds: CreationOptional<string[]>;
  declare status: CreationOptional<SubmissionStatus>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
TaskSubmission.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    taskId: { type: DataTypes.UUID, allowNull: false },
    round: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    submittedBy: { type: DataTypes.UUID, allowNull: true },
    reviewerId: { type: DataTypes.UUID, allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    links: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    evidence: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    attachmentIds: { type: DataTypes.ARRAY(DataTypes.UUID), allowNull: false, defaultValue: [] },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pending" },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "task_submissions" },
);

export const REVIEW_DECISIONS = ["approve", "reject", "request_revision", "reassign"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export class TaskReview extends Model<InferAttributes<TaskReview>, InferCreationAttributes<TaskReview>> {
  declare id: CreationOptional<string>;
  declare taskId: string;
  declare submissionId: CreationOptional<string | null>;
  declare reviewerId: CreationOptional<string | null>;
  declare decision: ReviewDecision;
  declare feedback: CreationOptional<string>;
  declare newReviewerId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
TaskReview.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    taskId: { type: DataTypes.UUID, allowNull: false },
    submissionId: { type: DataTypes.UUID, allowNull: true },
    reviewerId: { type: DataTypes.UUID, allowNull: true },
    decision: { type: DataTypes.STRING(20), allowNull: false },
    feedback: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    newReviewerId: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "task_reviews" },
);

export class TaskStatusHistory extends Model<InferAttributes<TaskStatusHistory>, InferCreationAttributes<TaskStatusHistory>> {
  declare id: CreationOptional<string>;
  declare taskId: string;
  declare fromStatus: CreationOptional<string | null>;
  declare toStatus: string;
  declare actorId: CreationOptional<string | null>;
  declare note: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
TaskStatusHistory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    taskId: { type: DataTypes.UUID, allowNull: false },
    fromStatus: { type: DataTypes.STRING(20), allowNull: true },
    toStatus: { type: DataTypes.STRING(20), allowNull: false },
    actorId: { type: DataTypes.UUID, allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "task_status_history" },
);

const TaskDependencies = through("task_dependencies");
Task.belongsToMany(Task, { through: TaskDependencies, as: "dependencies", foreignKey: "taskId", otherKey: "dependsOnId" });
Task.belongsToMany(Task, { through: TaskDependencies, as: "dependents", foreignKey: "dependsOnId", otherKey: "taskId" });
Task.hasMany(TaskGroupAssignment, { as: "groupAssignments", foreignKey: "taskId" });
Task.hasMany(TaskSubmission, { as: "submissions", foreignKey: "taskId" });
Task.belongsTo(User, { as: "reviewer", foreignKey: "reviewerId" });
TaskSubmission.belongsTo(Task, { foreignKey: "taskId" });
TaskReview.belongsTo(Task, { foreignKey: "taskId" });
// ---- Servers ---------------------------------------------------------------
// The VPSs behind our projects, reached over SSH by the server console. See
// modules/servers/bootstrap.ts for what the console can and can't do on a box.
export const SERVER_MODES = ["managed", "read-only"] as const;
export type ServerMode = (typeof SERVER_MODES)[number];
export const SERVER_STATUSES = ["unknown", "ok", "error"] as const;
export const SERVER_JOB_KINDS = ["update", "upgrade", "upgrade_docker", "reboot", "scan"] as const;
export type ServerJobKind = (typeof SERVER_JOB_KINDS)[number];
// Jobs that change the server — refused on read-only servers.
export const MUTATING_JOB_KINDS: readonly ServerJobKind[] = ["update", "upgrade", "upgrade_docker", "reboot"];
export const SERVER_JOB_STATUSES = ["running", "succeeded", "failed", "lost"] as const;

export class Server extends Model<InferAttributes<Server>, InferCreationAttributes<Server>> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare host: string;
  declare port: CreationOptional<number>;
  declare username: CreationOptional<string>;
  declare hostKeyFingerprint: CreationOptional<string | null>;
  declare mode: CreationOptional<ServerMode>;
  declare provider: CreationOptional<string>;
  declare notes: CreationOptional<string>;
  declare maintenanceStart: CreationOptional<string | null>;
  declare maintenanceMinutes: CreationOptional<number>;
  declare autoUpgrade: CreationOptional<boolean>;
  declare autoUpgradeDay: CreationOptional<number>;
  declare autoUpgradeHour: CreationOptional<number>;
  declare nextAutoUpgradeAt: CreationOptional<Date | null>;
  declare status: CreationOptional<string>;
  declare lastError: CreationOptional<string>;
  declare lastSeenAt: CreationOptional<Date | null>;
  declare lastStatsAt: CreationOptional<Date | null>;
  declare createdBy: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
Server.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    host: { type: DataTypes.STRING, allowNull: false },
    port: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 22 },
    username: { type: DataTypes.STRING, allowNull: false, defaultValue: "mbp-ops" },
    hostKeyFingerprint: { type: DataTypes.STRING, allowNull: true },
    mode: { type: DataTypes.STRING, allowNull: false, defaultValue: "managed" },
    provider: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    maintenanceStart: { type: DataTypes.STRING(5), allowNull: true },
    maintenanceMinutes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 60 },
    autoUpgrade: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    autoUpgradeDay: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    autoUpgradeHour: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    nextAutoUpgradeAt: { type: DataTypes.DATE, allowNull: true },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: "unknown" },
    lastError: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    lastSeenAt: { type: DataTypes.DATE, allowNull: true },
    lastStatsAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "servers" },
);

export class ServerSnapshot extends Model<
  InferAttributes<ServerSnapshot>,
  InferCreationAttributes<ServerSnapshot>
> {
  declare id: CreationOptional<string>;
  declare serverId: string;
  declare collectedAt: Date;
  declare pendingUpdates: number;
  declare securityUpdates: number;
  declare rebootRequired: boolean;
  declare load1: number;
  declare memUsedPct: number;
  declare diskUsedPct: number;
  declare data: Record<string, unknown>;
}
ServerSnapshot.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    serverId: { type: DataTypes.UUID, allowNull: false },
    collectedAt: { type: DataTypes.DATE, allowNull: false },
    pendingUpdates: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    securityUpdates: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    rebootRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    load1: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
    memUsedPct: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
    diskUsedPct: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
    data: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  },
  { sequelize, tableName: "server_snapshots", timestamps: false },
);

export class ServerJob extends Model<InferAttributes<ServerJob>, InferCreationAttributes<ServerJob>> {
  declare id: CreationOptional<string>;
  declare serverId: string;
  declare kind: ServerJobKind;
  declare status: CreationOptional<(typeof SERVER_JOB_STATUSES)[number]>;
  declare trigger: CreationOptional<"manual" | "scheduled">;
  declare triggeredById: CreationOptional<string | null>;
  declare remoteStarted: CreationOptional<string | null>;
  declare startedAt: Date;
  declare finishedAt: CreationOptional<Date | null>;
  declare exitCode: CreationOptional<number | null>;
  declare log: CreationOptional<string>;
  declare result: CreationOptional<Record<string, unknown> | null>;
  declare error: CreationOptional<string>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
ServerJob.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    serverId: { type: DataTypes.UUID, allowNull: false },
    kind: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: "running" },
    trigger: { type: DataTypes.STRING, allowNull: false, defaultValue: "manual" },
    triggeredById: { type: DataTypes.UUID, allowNull: true },
    remoteStarted: { type: DataTypes.STRING, allowNull: true },
    startedAt: { type: DataTypes.DATE, allowNull: false },
    finishedAt: { type: DataTypes.DATE, allowNull: true },
    exitCode: { type: DataTypes.INTEGER, allowNull: true },
    log: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    result: { type: DataTypes.JSONB, allowNull: true },
    error: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "server_jobs" },
);

const ServerProjects = sequelize.define("server_projects", {}, { tableName: "server_projects", timestamps: false });
Server.belongsToMany(Project, { through: ServerProjects, as: "projects", foreignKey: "serverId", otherKey: "projectId" });
Project.belongsToMany(Server, { through: ServerProjects, as: "servers", foreignKey: "projectId", otherKey: "serverId" });
Server.hasMany(ServerJob, { as: "jobs", foreignKey: "serverId" });
ServerJob.belongsTo(Server, { as: "server", foreignKey: "serverId" });
ServerJob.belongsTo(User, { as: "triggeredBy", foreignKey: "triggeredById" });

export const models = {
  User, MfaRecoveryCode, Department, Project, Label, Task, Issue, Comment, Activity,
  PullRequest, Attachment, Notification, Meeting, NotificationPreference, GoogleAccount, GithubAccount, ProjectRepo,
  BlacklistedEmail, CustomRole, DocumentationLink,
  AnalyticsSite, AnalyticsEvent, AnalyticsDaily, BlogChannel, BlogEditor,
  ProjectDatabase, DatabaseBackup, DatabaseBackupSchedule,
  Report,
  MeetingReport,
  ProjectCommit,
  Server, ServerSnapshot, ServerJob,
};
