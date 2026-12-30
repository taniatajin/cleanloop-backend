import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import { AppError } from "../../shared/errors/app-error";
import { ERROR_CODES } from "../../shared/errors/error-codes";
import { buildMeta, getPagination } from "../../shared/utils/pagination";
import { env } from "../../config/env";
import { getPaymentGateway } from "../../config/payment";
import { supportsTransactions } from "../../config/database";
import { PaymentModel } from "./payments.model";
import { CollectionRequestModel } from "../requests/requests.model";
import { AppUserModel } from "../users/users.model";
import { createNotification } from "../notifications/notifications.service";
import { recordAudit } from "../audit-logs/audit-logs.service";
import { getStripe } from "../../integrations/payment-gateways/stripe.adapter";

function generateTransactionId() {
  return `TXN-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

async function findPaymentOrThrow(paymentId: string | Types.ObjectId) {
  const id = String(paymentId);
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Payment not found", ERROR_CODES.NOT_FOUND);
  }
  const payment = await PaymentModel.findById(id);
  if (!payment) throw new AppError(404, "Payment not found", ERROR_CODES.NOT_FOUND);
  return payment;
}

export async function initiatePayment(customerId: string, requestId: string) {
  if (!Types.ObjectId.isValid(requestId)) {
    throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  }
  const request = await CollectionRequestModel.findById(requestId);
  if (!request) throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  if (request.customerId !== customerId) {
    throw new AppError(403, "You cannot pay for this request", ERROR_CODES.FORBIDDEN);
  }
  if (request.requestStatus !== "AWAITING_PAYMENT") {
    throw new AppError(409, "This request is not awaiting payment", ERROR_CODES.INVALID_TRANSITION);
  }
  if (request.paymentStatus === "PAID") {
    throw new AppError(409, "This request is already paid", ERROR_CODES.CONFLICT);
  }

  const amount = request.finalFee ?? request.estimatedFee;
  const gateway = getPaymentGateway();
  const customer = await AppUserModel.findOne({ authUserId: customerId }).lean();
  if (!customer) throw new AppError(404, "Customer profile not found", ERROR_CODES.NOT_FOUND);

  const transactionId = generateTransactionId();
  const idempotencyKey = `request:${String(request._id)}:${transactionId}`;

  const payment = await PaymentModel.create({
    requestId: request._id,
    customerId,
    provider: gateway.provider,
    transactionId,
    amount,
    currency: request.currency || "BDT",
    status: "INITIATED",
    verificationStatus: "UNVERIFIED",
    idempotencyKey,
  });

  try {
    const result = await gateway.initiate({
      amount,
      currency: request.currency || "BDT",
      transactionId,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone ?? undefined,
      productName: `CleanLoop pickup ${request.requestNumber}`,
      successUrl: `${env.BACKEND_URL}/api/payments/${gateway.provider.toLowerCase()}/success`,
      failUrl: `${env.BACKEND_URL}/api/payments/${gateway.provider.toLowerCase()}/fail`,
      cancelUrl: `${env.BACKEND_URL}/api/payments/${gateway.provider.toLowerCase()}/cancel`,
      ipnUrl: env.SSLCOMMERZ_IPN_URL,
    });

    payment.status = "PENDING";
    payment.sessionId = result.sessionId;
    payment.gatewayResponse = result.raw as Record<string, unknown>;
    await payment.save();

    request.paymentStatus = "PENDING";
    await request.save();

    return {
      paymentId: String(payment._id),
      redirectUrl: result.redirectUrl,
      transactionId: payment.transactionId,
    };
  } catch (error) {
    payment.status = "FAILED";
    payment.failureReason = error instanceof Error ? error.message : "Gateway initiation failed";
    await payment.save();
    throw error;
  }
}

async function markPaymentPaid(
  paymentId: string,
  result: { providerTransactionId?: string; raw: unknown }
) {
  const run = async () => {
    const payment = await findPaymentOrThrow(paymentId);
    if (payment.status === "PAID" && payment.verificationStatus === "VERIFIED") {
      return payment.toObject();
    }

    payment.status = "PAID";
    payment.verificationStatus = "VERIFIED";
    payment.paidAt = new Date();
    payment.providerTransactionId = result.providerTransactionId;
    payment.gatewayResponse = result.raw as Record<string, unknown>;
    await payment.save();

    await CollectionRequestModel.updateOne(
      { _id: payment.requestId },
      { $set: { requestStatus: "PAID", paymentStatus: "PAID" } }
    );

    await Promise.all([
      createNotification({
        userId: payment.customerId,
        type: "PAYMENT_PAID",
        title: "Payment successful",
        message: `Your payment of ৳${payment.amount} was verified. Thank you!`,
        resourceType: "payment",
        resourceId: String(payment._id),
      }),
      recordAudit({
        actorId: payment.customerId,
        actorRole: "CUSTOMER",
        action: "PAYMENT_PAID",
        resourceType: "payment",
        resourceId: String(payment._id),
        metadata: { amount: payment.amount, provider: payment.provider },
      }),
    ]);

    return payment.toObject();
  };

  if (!supportsTransactions()) return run();
  const session = await mongoose.startSession();
  try {
    let resultDoc: Record<string, unknown> | null = null;
    await session.withTransaction(async () => {
      resultDoc = await run();
    });
    return resultDoc;
  } finally {
    await session.endSession();
  }
}

export async function verifyPayment(paymentId: string) {
  const payment = await findPaymentOrThrow(paymentId);
  if (payment.status === "PAID" && payment.verificationStatus === "VERIFIED") {
    return payment.toObject();
  }
  if (payment.status === "CANCELLED" || payment.status === "FAILED") {
    return payment.toObject();
  }

  const gateway = getPaymentGateway();
  const result = await gateway.verify({
    transactionId: payment.transactionId,
    amount: payment.amount,
    currency: payment.currency,
    sessionId: payment.sessionId,
    providerTransactionId: payment.providerTransactionId,
    gatewayResponse: payment.gatewayResponse as Record<string, unknown> | null,
  });

  if (result.verified) {
    return markPaymentPaid(String(payment._id), result);
  }

  payment.verificationStatus = "REJECTED";
  payment.failureReason = result.failureReason;
  if (payment.status === "PENDING") payment.status = "FAILED";
  payment.gatewayResponse = result.raw as Record<string, unknown>;
  await payment.save();

  await CollectionRequestModel.updateOne(
    { _id: payment.requestId, requestStatus: "AWAITING_PAYMENT" },
    { $set: { paymentStatus: "FAILED" } }
  );
  return payment.toObject();
}

export async function markPaymentFailed(paymentId: string, status: "FAILED" | "CANCELLED", reason: string) {
  const payment = await findPaymentOrThrow(paymentId);
  if (payment.status === "PAID") return payment.toObject();
  payment.status = status;
  payment.failureReason = reason;
  payment.verificationStatus = "REJECTED";
  await payment.save();
  await CollectionRequestModel.updateOne(
    { _id: payment.requestId, requestStatus: "AWAITING_PAYMENT" },
    { $set: { paymentStatus: status === "CANCELLED" ? "UNPAID" : "FAILED" } }
  );
  return payment.toObject();
}

export async function getPaymentForCustomer(paymentId: string, actor: { userId: string; role: string }) {
  const payment = await findPaymentOrThrow(paymentId);
  if (actor.role !== "ADMIN" && payment.customerId !== actor.userId) {
    throw new AppError(403, "You cannot view this payment", ERROR_CODES.FORBIDDEN);
  }
  return payment.toObject();
}

export async function listMyPayments(customerId: string, query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = { customerId };
  if (typeof query.status === "string") filter.status = query.status;
  const [items, total] = await Promise.all([
    PaymentModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PaymentModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function findPaymentByTransactionId(transactionId: string) {
  return PaymentModel.findOne({ transactionId }).lean();
}

export async function handleSslcommerzCallback(outcome: "success" | "fail" | "cancel", body: Record<string, unknown>, isIpn = false) {
  const tranId = typeof body.tran_id === "string" ? body.tran_id : "";
  const payment = tranId ? await PaymentModel.findOne({ transactionId: tranId }) : null;
  if (!payment) {
    throw new AppError(404, "Payment not found for transaction", ERROR_CODES.NOT_FOUND);
  }

  if (outcome === "success") {
    payment.gatewayResponse = { ...(payment.gatewayResponse as object), ...body };
    await payment.save();
    await verifyPayment(String(payment._id));
    return payment.toObject();
  }

  const status = outcome === "cancel" ? "CANCELLED" : "FAILED";
  await markPaymentFailed(
    String(payment._id),
    status,
    typeof body.failreason === "string" ? body.failreason : `SSLCommerz ${outcome}`
  );
  if (!isIpn) return payment.toObject();
  return payment.toObject();
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new AppError(503, "Stripe webhook is not configured", ERROR_CODES.INTERNAL_ERROR);
  }
  if (!signature) {
    throw new AppError(400, "Missing Stripe signature", ERROR_CODES.VALIDATION_ERROR);
  }

  let event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw new AppError(400, "Invalid Stripe signature", ERROR_CODES.VALIDATION_ERROR);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as { id?: string; client_reference_id?: string | null; payment_status?: string };
    if (session.payment_status === "paid" && session.client_reference_id) {
      const payment = await PaymentModel.findOne({ transactionId: session.client_reference_id });
      if (payment) {
        payment.sessionId = session.id ?? payment.sessionId;
        await payment.save();
        await verifyPayment(String(payment._id));
      }
    }
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as { client_reference_id?: string | null };
    if (session.client_reference_id) {
      const payment = await PaymentModel.findOne({ transactionId: session.client_reference_id });
      if (payment) await markPaymentFailed(String(payment._id), "FAILED", "Stripe checkout failed");
    }
  }

  return { received: true };
}
