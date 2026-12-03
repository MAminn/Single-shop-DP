import type { BostaReceiverAddress } from "./service";

export interface StoredOrderAddress {
  shippingAddress: string;
  /** Checkout "City" field: the Bosta area name for picker orders. */
  shippingCity: string;
  /** Checkout "Governorate" field: Bosta calls this the city. */
  shippingState?: string | null;
  shippingDistrict?: string | null;
  bostaDistrictId?: string | null;
}

/**
 * The only place an order's columns are mapped onto Bosta's address fields.
 * Every send path uses it, so they can't disagree about which of our columns
 * is Bosta's "city" (they did: online-paid orders were sent swapped).
 */
export function buildBostaDropOff(row: StoredOrderAddress): BostaReceiverAddress {
  return {
    firstLine: row.shippingAddress,
    city: row.shippingState || row.shippingCity,
    zone: row.shippingCity || undefined,
    districtHint: row.shippingDistrict || undefined,
    districtId: row.bostaDistrictId || undefined,
  };
}
