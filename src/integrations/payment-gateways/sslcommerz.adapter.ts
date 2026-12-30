import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import type {
  GatewayInitInput,
  GatewayInitResult,
  GatewayVerifyInput,
  GatewayVerifyResult,
  PaymentGateway,
} from "./payment-gateway.interface.js";

const SANDBOX_BASE = "https://sandbox.sslcommerz.com";
const LIVE_BASE = "https://securepay.sslcommerz.com";

export class SslcommerzAdapter implements PaymentGateway {
  readonly provider = "SSLCOMMERZ" as const;

  private get baseUrl() {
    if (env.SSLCOMMERZ_BASE_URL) return env.SSLCOMMERZ_BASE_URL.replace(/\/$/, "");
    return env.SSLCOMMERZ_IS_LIVE ? LIVE_BASE : SANDBOX_BASE;
  }

  private assertConfig() {
    if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
      throw new AppError(503, "SSLCommerz is not configured", ERROR_CODES.INTERNAL_ERROR);
    }
  }

  async initiate(input: GatewayInitInput): Promise<GatewayInitResult> {
    this.assertConfig();

    const body = new URLSearchParams({
      store_id: env.SSLCOMMERZ_STORE_ID!,
      store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
      total_amount: input.amount.toFixed(2),
      currency: input.currency,
      tran_id: input.transactionId,
      success_url: env.SSLCOMMERZ_SUCCESS_URL || input.successUrl,
      fail_url: env.SSLCOMMERZ_FAIL_URL || input.failUrl,
      cancel_url: env.SSLCOMMERZ_CANCEL_URL || input.cancelUrl,
      ipn_url: env.SSLCOMMERZ_IPN_URL || input.ipnUrl || "",
      cus_name: input.customerName,
      cus_email: input.customerEmail,
      cus_phone: input.customerPhone || "01700000000",
      cus_add1: "N/A",
      cus_city: "Dhaka",
      cus_country: "Bangladesh",
      shipping_method: "NO",
      product_name: input.productName,
      product_category: "Waste Collection Service",
      product_profile: "general",
    });

    const response = await fetch(`${this.baseUrl}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const payload = (await response.json().catch(() => null)) as
      | { status?: string; GatewayPageURL?: string; sessionkey?: string; failedreason?: string }
      | null;

    if (!payload || payload.status !== "SUCCESS" || !payload.GatewayPageURL) {
      throw new AppError(
        502,
        payload?.failedreason || "SSLCommerz session could not be created",
        ERROR_CODES.INTERNAL_ERROR
      );
    }

    return {
      redirectUrl: payload.GatewayPageURL,
      sessionId: payload.sessionkey,
      raw: payload,
    };
  }

  async verify(input: GatewayVerifyInput): Promise<GatewayVerifyResult> {
    this.assertConfig();
    const valId = input.gatewayResponse?.val_id;
    if (typeof valId !== "string" || !valId) {
      return { verified: false, failureReason: "Missing val_id", raw: input.gatewayResponse };
    }

    const query = new URLSearchParams({
      val_id: valId,
      store_id: env.SSLCOMMERZ_STORE_ID!,
      store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
      format: "json",
    });

    const response = await fetch(
      `${this.baseUrl}/validator/api/validationserverAPI.php?${query.toString()}`
    );
    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;

    if (!payload) {
      return { verified: false, failureReason: "Empty validator response", raw: null };
    }

    const status = String(payload.status || "");
    const amount = Number(payload.amount || 0);
    const tranId = String(payload.tran_id || "");
    const bankTranId = typeof payload.bank_tran_id === "string" ? payload.bank_tran_id : undefined;

    const valid = ["VALID", "VALIDATED"].includes(status);
    const amountMatches = Math.abs(amount - input.amount) < 0.01;
    const tranMatches = !tranId || tranId === input.transactionId;

    if (!valid || !amountMatches || !tranMatches) {
      return {
        verified: false,
        failureReason: `SSLCommerz validation failed (status=${status})`,
        raw: payload,
      };
    }

    return { verified: true, providerTransactionId: bankTranId, raw: payload };
  }
}
