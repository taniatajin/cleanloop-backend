export type GatewayProvider = "SSLCOMMERZ" | "STRIPE";

export type GatewayInitInput = {
  amount: number;
  currency: string;
  transactionId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  productName: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl?: string;
};

export type GatewayInitResult = {
  redirectUrl: string;
  sessionId?: string;
  raw: unknown;
};

export type GatewayVerifyInput = {
  transactionId: string;
  amount: number;
  currency: string;
  sessionId?: string | null;
  providerTransactionId?: string | null;
  gatewayResponse?: Record<string, unknown> | null;
};

export type GatewayVerifyResult = {
  verified: boolean;
  providerTransactionId?: string;
  failureReason?: string;
  raw: unknown;
};

export interface PaymentGateway {
  readonly provider: GatewayProvider;
  initiate(input: GatewayInitInput): Promise<GatewayInitResult>;
  verify(input: GatewayVerifyInput): Promise<GatewayVerifyResult>;
}
