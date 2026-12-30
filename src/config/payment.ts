import { env } from "./env";
import type { PaymentGateway } from "../integrations/payment-gateways/payment-gateway.interface";
import { SslcommerzAdapter } from "../integrations/payment-gateways/sslcommerz.adapter";
import { StripeAdapter } from "../integrations/payment-gateways/stripe.adapter";

export function getPaymentGateway(): PaymentGateway {
  if (env.PAYMENT_PROVIDER === "stripe") {
    return new StripeAdapter();
  }
  return new SslcommerzAdapter();
}
