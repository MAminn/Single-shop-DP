import React from "react";
import { Gift } from "lucide-react";
import type { AppliedOfferSummary } from "./AppliedOffersSavings";

/** "EGP 1,950" — thousands separators, no trailing .00 on whole amounts. */
export function formatMoney(currency: string, amount: number): string {
  const whole = Math.abs(amount - Math.round(amount)) < 0.005;
  const text = whole
    ? Math.round(amount).toLocaleString("en-US")
    : amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${currency} ${text}`;
}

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
    <span className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
      <Gift className="h-3 w-3" />
      Free with {offerName}
    </span>
  );
}

/** Pill next to the cart heading: how many bottles are in the cart. */
export function BottleCountPill({ count }: { count: number }) {
  return (
    <span className="ms-3 inline-block rounded-full border border-stone-200 bg-white px-3 py-0.5 align-middle text-[12px] font-medium normal-case tracking-normal text-stone-600">
      {count} {count === 1 ? "bottle" : "bottles"}
    </span>
  );
}

const METHODS = ["Cash on delivery", "Visa", "Mastercard", "Meeza", "Apple Pay"];

/** "Cash on delivery or pay online" row under the checkout button. */
export function PaymentBadges() {
  return (
    <div className="mt-4 text-center">
      <p className="text-[12px] sm:text-[13px] text-stone-600">Cash on delivery or pay online</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-1.5">
        {METHODS.map((m) => (
          <li
            key={m}
            className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700">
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
    <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3.5 py-2 text-[12.5px] sm:px-4 sm:py-2.5 sm:text-[14px]">
      <span className="font-medium text-emerald-700">You are saving</span>
      <span className="font-semibold text-emerald-700">
        {formatMoney(currency, amount)}
      </span>
    </div>
  );
}

/** Dark pill checkout button: label left, total + teal arrow right. */
export function CheckoutPill({
  label,
  total,
  currency,
  onClick,
  disabled,
  className = "",
}: {
  label: string;
  total: number;
  currency: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between min-h-[54px] rounded-[15px] bg-[#1b1917] py-2 pl-[18px] pr-[9px] text-white sm:rounded-2xl sm:py-3 sm:pl-6 sm:pr-3 transition-opacity disabled:opacity-50 ${className}`}>
      <span className="text-[13px] font-extrabold uppercase tracking-wide sm:text-[15px]">
        {label}
      </span>
      <span className="flex items-center gap-2.5 sm:gap-4">
        <span className="border-l border-white/25 pl-3 text-[15px] font-bold sm:border-white/20 sm:pl-4 sm:text-[14px]">
          {formatMoney(currency, total)}
        </span>
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#0f1412]"
          style={{ background: "#4fe3c1" }}>
          →
        </span>
      </span>
    </button>
  );
}

interface SummaryItem {
  price: number;
  originalPrice?: number | null;
  quantity: number;
}

export interface SummaryBase {
  /** Sum of regular (pre-sale) prices. */
  regularTotal: number;
  /** Money taken off by sale prices alone (before offers/promo). */
  saleDiscount: number;
  /** "3 × 800" when every bottle has the same regular price, else null. */
  regularDetail: string | null;
  /** "150 off each" when every bottle has the same sale discount, else null. */
  saleDetail: string | null;
}

/** What the order summary opens with: the regular price, then the sale reduction. */
export function summaryBase(items: SummaryItem[], currency: string): SummaryBase {
  const unit = (i: SummaryItem) => i.originalPrice ?? i.price;
  const qty = items.reduce((s, i) => s + i.quantity, 0);
  const regularTotal = items.reduce((s, i) => s + unit(i) * i.quantity, 0);
  const sold = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const regulars = new Set(items.map(unit));
  const offs = new Set(items.map((i) => unit(i) - i.price));
  const oneRegular = regulars.size === 1 ? [...regulars][0]! : null;
  const oneOff = offs.size === 1 ? [...offs][0]! : null;
  return {
    regularTotal,
    saleDiscount: Math.max(0, regularTotal - sold),
    regularDetail:
      oneRegular !== null ? `${qty} × ${formatMoney(currency, oneRegular).replace(`${currency} `, "")}` : null,
    saleDetail:
      oneOff !== null && oneOff > 0
        ? `${formatMoney(currency, oneOff).replace(`${currency} `, "")} off each`
        : null,
  };
}
