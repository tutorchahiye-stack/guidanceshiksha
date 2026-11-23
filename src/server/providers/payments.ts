import "server-only";
/**
 * Payment gateway abstraction. Razorpay when RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET are set; otherwise a
 * MockGateway with a fake hosted checkout (dev; disabled in production unless PAYMENTS_ALLOW_MOCK=1).
 *
 * Flow: createOrder() -> client pays (Razorpay Checkout JS / mock checkout page) -> client posts
 * {orderId, paymentId, signature} to your verify route -> verifyPayment() -> services/payments.confirmPayment().
 * Webhooks: verifyWebhook(rawBody, signatureHeader) -> parseWebhook(rawBody) -> confirmPayment()/failPayment().
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env, getAuthSecret, isProd } from "../env";

export type CreateOrderInput = { amountPaise: number; receipt: string; currency?: string; notes?: Record<string, string> };
export type GatewayOrder = {
  gateway: "razorpay" | "mock";
  orderId: string;
  amountPaise: number;
  currency: string;
  /** Public data for the client checkout (Razorpay: keyId; mock: checkoutUrl). */
  checkout: { keyId?: string; checkoutUrl?: string };
  raw: Record<string, unknown>;
};
export type VerifyInput = { orderId: string; paymentId: string; signature: string };
export type WebhookEvent = { type: "paid" | "failed" | "refunded" | "other"; orderId?: string; paymentId?: string; amountPaise?: number; reason?: string; raw: Record<string, unknown> };

export interface PaymentGateway {
  readonly name: "razorpay" | "mock";
  createOrder(input: CreateOrderInput): Promise<GatewayOrder>;
  /** Verify the checkout callback signature (constant-time). */
  verifyPayment(input: VerifyInput): boolean;
  /** Verify the webhook signature over the RAW request body. */
  verifyWebhook(rawBody: string, signatureHeader: string | null): boolean;
  parseWebhook(rawBody: string): WebhookEvent;
}

const hmac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");
function safeEq(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

class RazorpayGateway implements PaymentGateway {
  readonly name = "razorpay" as const;
  constructor(private readonly keyId: string, private readonly keySecret: string) {}

  async createOrder(i: CreateOrderInput): Promise<GatewayOrder> {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: i.amountPaise, currency: i.currency ?? "INR", receipt: i.receipt.slice(0, 40), notes: i.notes ?? {} }),
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; error?: { description?: string } } & Record<string, unknown>;
    if (!res.ok || !json.id) throw new Error(`Razorpay order failed: ${json.error?.description ?? res.status}`);
    return { gateway: "razorpay", orderId: json.id, amountPaise: i.amountPaise, currency: i.currency ?? "INR", checkout: { keyId: this.keyId }, raw: json };
  }
  verifyPayment({ orderId, paymentId, signature }: VerifyInput): boolean {
    return safeEq(hmac(this.keySecret, `${orderId}|${paymentId}`), signature);
  }
  verifyWebhook(rawBody: string, sig: string | null): boolean {
    const secret = env.razorpayWebhookSecret;
    return !!secret && !!sig && safeEq(hmac(secret, rawBody), sig);
  }
  parseWebhook(rawBody: string): WebhookEvent {
    const j = JSON.parse(rawBody) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; error_description?: string } } } } & Record<string, unknown>;
    const p = j.payload?.payment?.entity;
    const type = j.event === "payment.captured" || j.event === "order.paid" ? "paid" : j.event === "payment.failed" ? "failed" : j.event?.startsWith("refund") ? "refunded" : "other";
    return { type, orderId: p?.order_id, paymentId: p?.id, amountPaise: p?.amount, reason: p?.error_description, raw: j };
  }
}

/** Dev gateway. Signatures use AUTH_SECRET so only the mock checkout page (server side) can produce valid ones. */
class MockGateway implements PaymentGateway {
  readonly name = "mock" as const;
  async createOrder(i: CreateOrderInput): Promise<GatewayOrder> {
    const orderId = `mock_order_${randomBytes(8).toString("hex")}`;
    return {
      gateway: "mock", orderId, amountPaise: i.amountPaise, currency: i.currency ?? "INR",
      checkout: { checkoutUrl: `/api/payments/mock-checkout?order=${orderId}` }, // route to be provided by the payments feature
      raw: { mock: true, receipt: i.receipt },
    };
  }
  verifyPayment({ orderId, paymentId, signature }: VerifyInput): boolean {
    return safeEq(mockSign(orderId, paymentId), signature);
  }
  verifyWebhook(rawBody: string, sig: string | null): boolean {
    return !!sig && safeEq(hmac(getAuthSecret(), rawBody), sig);
  }
  parseWebhook(rawBody: string): WebhookEvent {
    const j = JSON.parse(rawBody) as { type?: string; orderId?: string; paymentId?: string; amountPaise?: number } & Record<string, unknown>;
    return { type: j.type === "paid" || j.type === "failed" ? j.type : "other", orderId: j.orderId, paymentId: j.paymentId, amountPaise: j.amountPaise, raw: j };
  }
}

/** What the mock checkout page calls on "Pay": returns {paymentId, signature} for the order. */
export function mockCheckoutComplete(orderId: string): { paymentId: string; signature: string } {
  const paymentId = `mock_pay_${randomBytes(8).toString("hex")}`;
  return { paymentId, signature: mockSign(orderId, paymentId) };
}
const mockSign = (orderId: string, paymentId: string) => hmac(getAuthSecret(), `${orderId}|${paymentId}`);

let instance: PaymentGateway | undefined;
export function getPaymentGateway(): PaymentGateway {
  if (!instance) {
    const id = env.razorpayKeyId, secret = env.razorpayKeySecret;
    if (id && secret) instance = new RazorpayGateway(id, secret);
    else {
      if (isProd() && !env.allowMockPayments) throw new Error("Payment gateway not configured: set RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET (or PAYMENTS_ALLOW_MOCK=1 for staging)");
      instance = new MockGateway();
    }
  }
  return instance;
}
