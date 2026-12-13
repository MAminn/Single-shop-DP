/**
 * One Purchase per order, no matter how many times or from where it fires.
 *
 * The browser pixel (online-paid orders) and the server relay (COD orders,
 * once an admin confirms) both use this ID. Ad platforms merge events that
 * share an ID, and our own tracking_event table has a unique index on it, so a
 * repeat (reopened confirmation link, double click, two jobs racing) cannot
 * be counted as a second sale.
 */
export function purchaseEventId(orderId: string): string {
  return `purchase_${orderId}`;
}
