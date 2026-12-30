import type { PaymentGateway } from "../integrations/payment-gateways/payment-gateway.interface";
import { SslcommerzAdapter } from "../integrations/payment-gateways/sslcommerz.adapter";

export function getPaymentGateway(): PaymentGateway {
  return new SslcommerzAdapter();
}
