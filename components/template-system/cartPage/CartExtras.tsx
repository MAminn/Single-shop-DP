import React from "react";
import { Gift } from "lucide-react";
import type { AppliedOfferSummary } from "./AppliedOffersSavings";

/** First applied offer that discounts money (not just free shipping). */
export function freeItemOfferName(
  offers: AppliedOfferSummary[] | undefined,
): string | null {
  const o = (offers ?? []).find((x) => x.discountAmount > 0);
  return o ? o.name : null;
}

/** Green tag under an item that is free because of an offer. */
export function FreeItemTag({ offerName }: { offerName: string | null }) {
  if (!offerName) return null;
  return (
    <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
      <Gift className="h-3 w-3" />
      Free with {offerName}
    </span>
  );
}

/** Pill next to the cart heading: how many bottles are in the cart. */
export function BottleCountPill({ count }: { count: number }) {
  return (
    <span className="ms-2 inline-block rounded-full border border-gray-200 bg-white px-2.5 py-0.5 align-middle text-[12px] font-normal text-gray-600">
      {count} {count === 1 ? "bottle" : "bottles"}
    </span>
  );
}

const METHODS = ["Cash on delivery", "Visa", "Mastercard", "Meeza", "Apple Pay"];

/** "Cash on delivery or pay online" row under the checkout button. */
export function PaymentBadges() {
  return (
    <div className="mt-4 text-center">
      <p className="text-[12px] text-gray-500">Cash on delivery or pay online</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-1.5">
        {METHODS.map((m) => (
          <li
            key={m}
            className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600"
          >
            {m}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Green "You are saving" box. Hidden when nothing was saved. */
export function SavingBox({
  amount,
  currency,
}: {
  amount: number;
  currency: string;
}) {
  if (amount <= 0.001) return null;
  return (
    <div className="mt-3 flex items-center justify-between rounded-md bg-emerald-50 px-3 py-2 text-[13px]">
      <span className="text-emerald-700">You are saving</span>
      <span className="font-semibold text-emerald-700">
        {amount.toFixed(2)} {currency}
      </span>
    </div>
  );
}
