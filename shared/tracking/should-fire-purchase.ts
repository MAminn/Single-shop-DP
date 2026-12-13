export type PurchasePaymentState =
  | "none"
  | "success"
  | "pending"
  | "cancelled"
  | "failed";

/**
 * Whether the confirmation page may fire the browser Purchase event.
 *
 * Only for an online payment the server itself reports as paid. A bare
 * /order-confirmation?id=... link, a cash-on-delivery order (relayed later by
 * the server once an admin confirms it), a pending/cancelled/failed payment,
 * or a payment still being verified must never count as a purchase.
 */
export function shouldFirePurchase(input: {
  orderId: string;
  isCod: boolean;
  paymentState: PurchasePaymentState;
  verifiedPaymentStatus: string | null;
}): boolean {
  return (
    input.orderId.length > 0 &&
    !input.isCod &&
    input.paymentState === "success" &&
    input.verifiedPaymentStatus === "paid"
  );
}
