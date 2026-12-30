import Stripe from "stripe";
import { env } from "../../config/env";
import { AppError } from "../../shared/errors/app-error";
import { ERROR_CODES } from "../../shared/errors/error-codes";
import type {
  GatewayInitInput,
  GatewayInitResult,
  GatewayVerifyInput,
  GatewayVerifyResult,
  PaymentGateway,
} from "./payment-gateway.interface";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(503, "Stripe is not configured", ERROR_CODES.INTERNAL_ERROR);
  }
  if (!stripeClient) stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  return stripeClient;
}

export class StripeAdapter implements PaymentGateway {
  readonly provider = "STRIPE" as const;

  async initiate(input: GatewayInitInput): Promise<GatewayInitResult> {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: input.customerEmail,
      client_reference_id: input.transactionId,
      metadata: { transactionId: input.transactionId },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: input.currency.toLowerCase(),
            unit_amount: Math.round(input.amount * 100),
            product_data: { name: input.productName },
          },
        },
      ],
      success_url: env.STRIPE_SUCCESS_URL || input.successUrl,
      cancel_url: env.STRIPE_CANCEL_URL || input.cancelUrl,
    });

    if (!session.url) {
      throw new AppError(502, "Stripe session URL is missing", ERROR_CODES.INTERNAL_ERROR);
    }

    return { redirectUrl: session.url, sessionId: session.id, raw: session };
  }

  async verify(input: GatewayVerifyInput): Promise<GatewayVerifyResult> {
    if (!input.sessionId) {
      return { verified: false, failureReason: "Missing Stripe session id", raw: null };
    }
    const session = await getStripe().checkout.sessions.retrieve(input.sessionId);
    const paid = session.payment_status === "paid";
    const amountMatches =
      typeof session.amount_total === "number" &&
      Math.abs(session.amount_total - Math.round(input.amount * 100)) === 0;
    const refMatches = !session.client_reference_id || session.client_reference_id === input.transactionId;

    if (!paid || !amountMatches || !refMatches) {
      return {
        verified: false,
        failureReason: `Stripe verification failed (payment_status=${session.payment_status})`,
        raw: session,
      };
    }

    return {
      verified: true,
      providerTransactionId:
        typeof session.payment_intent === "string" ? session.payment_intent : undefined,
      raw: session,
    };
  }
}
