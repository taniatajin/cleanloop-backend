import type { Request, Response } from "express";
import { env } from "../../config/env";
import { ok, okPaginated } from "../../shared/utils/response";
import * as paymentsService from "./payments.service";
import { recordAuditFromRequest } from "../audit-logs/audit-logs.service";

export async function initiate(req: Request, res: Response) {
  const result = await paymentsService.initiatePayment(
    req.user!.userId,
    String(req.params.requestId)
  );
  await recordAuditFromRequest(req, {
    action: "PAYMENT_INITIATED",
    resourceType: "request",
    resourceId: String(req.params.requestId),
    metadata: { paymentId: result.paymentId },
  });
  return ok(res, result, "Payment initiated", 201);
}

export async function listMine(req: Request, res: Response) {
  const { items, meta } = await paymentsService.listMyPayments(
    req.user!.userId,
    req.query as Record<string, unknown>
  );
  return okPaginated(res, items, meta);
}

export async function getOne(req: Request, res: Response) {
  const payment = await paymentsService.getPaymentForCustomer(String(req.params.paymentId), {
    userId: req.user!.userId,
    role: req.user!.role,
  });
  if (payment.status === "PENDING" || payment.status === "INITIATED") {
    const verified = await paymentsService.verifyPayment(String(payment._id));
    return ok(res, verified);
  }
  return ok(res, payment);
}

function frontendResultRedirect(res: Response, paymentId: string) {
  return res.redirect(302, `${env.FRONTEND_URL}/payment/result?paymentId=${paymentId}`);
}

export function sslcommerzCallback(outcome: "success" | "fail" | "cancel") {
  return async (req: Request, res: Response) => {
    const payment = await paymentsService.handleSslcommerzCallback(
      outcome,
      req.body as Record<string, unknown>
    );
    return frontendResultRedirect(res, String(payment._id));
  };
}

export async function sslcommerzIpn(req: Request, res: Response) {
  await paymentsService.handleSslcommerzCallback("success", req.body as Record<string, unknown>, true);
  return res.status(200).json({ received: true });
}

export async function stripeWebhook(req: Request, res: Response) {
  const rawBody = req.body as Buffer;
  const signature = req.headers["stripe-signature"];
  await paymentsService.handleStripeWebhook(rawBody, Array.isArray(signature) ? signature[0] : signature);
  return res.status(200).json({ received: true });
}
