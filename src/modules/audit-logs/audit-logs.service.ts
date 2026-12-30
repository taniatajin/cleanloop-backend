import type { Request } from "express";
import { AuditLogModel } from "./audit-logs.model.js";

type AuditInput = {
  actorId: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await AuditLogModel.create(input);
  } catch (error) {
    console.error("Audit log failed:", error);
  }
}

export async function recordAuditFromRequest(req: Request, input: Omit<AuditInput, "actorId" | "actorRole" | "ip">) {
  if (!req.user) return;
  await recordAudit({
    ...input,
    actorId: req.user.userId,
    actorRole: req.user.role,
    ip: req.ip,
  });
}
