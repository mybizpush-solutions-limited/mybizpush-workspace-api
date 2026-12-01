import { Router } from "express";
import multer from "multer";
import { Op } from "sequelize";
import { z } from "zod";
import { env } from "../../config/env";
import { audit } from "../../lib/audit";
import { renderEmail, sendEmail } from "../../lib/email";
import { asyncHandler, badRequest, notFound } from "../../lib/errors";
import { requireAuth, requirePermission } from "../../middleware/auth";
import { rateLimit } from "../../middleware/rateLimit";
import { User } from "../../models";

export const mailRouter = Router();
mailRouter.use(requireAuth);

const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: MAX_FILES } });

// Multipart sends arrays as JSON strings; plain JSON sends them as arrays.
const list = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess((value) => (typeof value === "string" ? (value.trim() ? JSON.parse(value) : []) : value ?? []), z.array(item));

const schema = z.object({
  to: list(z.string().uuid()).pipe(z.array(z.string().uuid()).min(1, "Choose at least one staff member").max(50)),
  cc: list(z.string().trim().toLowerCase().email()).pipe(z.array(z.string()).max(20)),
  bcc: list(z.string().trim().toLowerCase().email()).pipe(z.array(z.string()).max(20)),
  subject: z.string().trim().min(1, "Add a subject").max(200),
  body: z.string().trim().min(1, "Write a message").max(20_000),
});

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 12px;">${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");

// "Ada via MyBizPush <noreply@...>": the sender's name on the shared sending address.
function fromFor(name: string) {
  const address = /<([^>]+)>/.exec(env.EMAIL_FROM)?.[1] ?? env.EMAIL_FROM;
  return `${name.replace(/["<>]/g, "")} via MyBizPush <${address}>`;
}

mailRouter.post(
  "/",
  requirePermission("mail.send"),
  rateLimit({ windowSec: 3600, max: 30, keyPrefix: "staff-mail", key: (req) => req.auth?.sub ?? req.ip ?? "anon" }),
  upload.array("attachments", MAX_FILES),
  asyncHandler(async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Check the email and try again");
    const { to, cc, bcc, subject, body } = parsed.data;

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES) throw badRequest("Attachments can be 20 MB in total");

    const [sender, recipients] = await Promise.all([
      User.findByPk(req.auth!.sub, { attributes: ["name", "email"] }),
      User.findAll({ where: { id: { [Op.in]: to }, status: "active" }, attributes: ["id", "email"] }),
    ]);
    if (!sender) throw notFound("User not found");
    if (recipients.length !== new Set(to).size) throw badRequest("Some recipients aren't active staff");

    await sendEmail({
      from: fromFor(sender.name),
      replyTo: sender.email,
      to: recipients.map((user) => user.email),
      cc,
      bcc,
      subject,
      html: renderEmail({ heading: subject, bodyHtml: paragraphs(body), footnote: `Sent by ${escapeHtml(sender.name)} from MyBizPush Workspace. Reply to this email to answer ${escapeHtml(sender.name)} directly.` }),
      text: body,
      attachments: files.map((file) => ({ filename: file.originalname, content: file.buffer, contentType: file.mimetype })),
    });

    await audit({
      req,
      action: "mail.sent",
      target: { type: "user", id: req.auth!.sub },
      after: { to: recipients.map((user) => user.id), cc: cc.length, bcc: bcc.length, attachments: files.length, subject },
    });
    res.status(201).json({ sent: true, recipients: recipients.length + cc.length + bcc.length });
  }),
);
