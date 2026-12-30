import type { PaymentGateway } from "../integrations/payment-gateways/payment-gateway.interface.js";
import { SslcommerzAdapter } from "../integrations/payment-gateways/sslcommerz.adapter.js";

export function getPaymentGateway(): PaymentGateway {
  return new SslcommerzAdapter();
}
