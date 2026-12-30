import type { Request, Response } from "express";
import { created, ok, okPaginated } from "../../shared/utils/response.js";
import * as requestsService from "./requests.service.js";
import { recordAuditFromRequest } from "../audit-logs/audit-logs.service.js";

export async function create(req: Request, res: Response) {
  const request = await requestsService.createRequest(req.user!.userId, req.body);
  return created(res, request, "Pickup request created");
}

export async function listMy(req: Request, res: Response) {
  const { items, meta } = await requestsService.listMyRequests(
    req.user!.userId,
    req.query as Record<string, unknown>
  );
  return okPaginated(res, items, meta);
}

export async function getOne(req: Request, res: Response) {
  const request = await requestsService.getRequestById(String(req.params.requestId), {
    userId: req.user!.userId,
    role: req.user!.role,
  });
  return ok(res, request);
}

export async function cancel(req: Request, res: Response) {
  const request = await requestsService.cancelRequest(String(req.params.requestId), req.user!.userId);
  return ok(res, request, "Request cancelled");
}

export async function listAll(req: Request, res: Response) {
  const { items, meta } = await requestsService.listAllRequests(req.query as Record<string, unknown>);
  return okPaginated(res, items, meta);
}

export async function assign(req: Request, res: Response) {
  const request = await requestsService.assignOperator(
    String(req.params.requestId),
    String(req.body.operatorId)
  );
  await recordAuditFromRequest(req, {
    action: "REQUEST_ASSIGNED",
    resourceType: "request",
    resourceId: String(req.params.requestId),
    metadata: { operatorId: req.body.operatorId },
  });
  return ok(res, request, "Operator assigned");
}

export async function reassign(req: Request, res: Response) {
  const request = await requestsService.reassignOperator(
    String(req.params.requestId),
    String(req.body.operatorId)
  );
  await recordAuditFromRequest(req, {
    action: "REQUEST_REASSIGNED",
    resourceType: "request",
    resourceId: String(req.params.requestId),
    metadata: { operatorId: req.body.operatorId },
  });
  return ok(res, request, "Operator reassigned");
}

export async function reject(req: Request, res: Response) {
  const request = await requestsService.rejectRequest(
    String(req.params.requestId),
    String(req.body.rejectionReason)
  );
  return ok(res, request, "Request rejected");
}

export async function listOperator(req: Request, res: Response) {
  const { items, meta } = await requestsService.listOperatorRequests(
    req.user!.userId,
    req.query as Record<string, unknown>
  );
  return okPaginated(res, items, meta);
}

export async function schedule(req: Request, res: Response) {
  const request = await requestsService.scheduleRequest(
    String(req.params.requestId),
    req.user!.userId,
    req.body
  );
  return ok(res, request, "Pickup scheduled");
}

export async function recordCollection(req: Request, res: Response) {
  const request = await requestsService.recordCollection(
    String(req.params.requestId),
    req.user!.userId,
    req.body
  );
  return ok(res, request, "Collection recorded");
}

export async function finalizeFee(req: Request, res: Response) {
  const request = await requestsService.finalizeCollectionFee(
    String(req.params.requestId),
    req.user!.userId
  );
  return ok(res, request, "Final fee calculated");
}
