import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "#root/lib/utils";
import { formatMoney } from "./CartExtras";

export interface AppliedOfferSummary {
  name: string;
  discountAmount: number;
  freeShipping?: boolean;
}

interface AppliedOffersSavingsProps {
  appliedOffers?: AppliedOfferSummary[];
  /** Promo code discount — included in sticky-banner total only */
  promoDiscount?: number;
  currency?: string;
  /** inline = order summary row; sticky-banner = mobile checkout strip */
  variant?: "inline" | "sticky-banner";
}

function formatOfferAmount(
  offer: AppliedOfferSummary,
  currency: string,
): string {
  if (offer.freeShipping && offer.discountAmount === 0) {
    return "Free shipping";
  }
  return `−${formatMoney(currency, offer.discountAmount)}`;
}

export function AppliedOffersSavings({
  appliedOffers = [],
  promoDiscount = 0,
  currency = "EGP",
  variant = "inline",
}: AppliedOffersSavingsProps) {
  const [expanded, setExpanded] = useState(false);

  const offersTotal = appliedOffers.reduce((s, o) => s + o.discountAmount, 0);
  const totalSavings = offersTotal + promoDiscount;

  if (appliedOffers.length === 0 && promoDiscount <= 0) return null;

  const toggle = () => setExpanded((prev) => !prev);

  const details = (
    <ul className="mt-2 space-y-1.5 border-t border-current/20 pt-2">
      {appliedOffers.map((offer) => (
        <li
          key={offer.name}
          className="flex items-start justify-between gap-3 text-[11px] leading-snug"
        >
          <span className="min-w-0 break-words">{offer.name}</span>
          <span className="shrink-0 font-semibold">
            {formatOfferAmount(offer, currency)}
          </span>
        </li>
      ))}
      {promoDiscount > 0 && (
        <li className="flex items-center justify-between gap-3 text-[11px]">
          <span>Promo code</span>
          <span className="font-semibold">
            −{promoDiscount.toFixed(2)} {currency}
          </span>
        </li>
      )}
    </ul>
  );

  if (variant === "sticky-banner") {
    if (totalSavings <= 0) return null;

    return (
      <div className="bg-emerald-600 text-white">
        <button
          type="button"
          onClick={toggle}
          className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left"
          aria-expanded={expanded}
        >
          <span className="text-[11px] font-semibold tracking-wide">
            🎉 Saving {currency}
            {totalSavings.toFixed(2)}
            {!expanded && (
              <span className="font-normal opacity-90"> — tap for details</span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
        {expanded && (
          <div className="border-t border-emerald-500/40 px-4 pb-2.5 opacity-95">
            {details}
          </div>
        )}
      </div>
    );
  }

  // One visible row per offer that took money off, each with its own amount.
  // Free shipping has no amount to show here — it appears on the Shipping row.
  const discountOffers = appliedOffers.filter((o) => o.discountAmount > 0);
  if (discountOffers.length === 0) return null;

  return (
    <div className="space-y-3 text-[13px] text-emerald-700">
      {discountOffers.map((offer) => (
        <div
          key={offer.name}
          className="flex items-start justify-between gap-3"
        >
          <span className="min-w-0 break-words">{offer.name}</span>
          <span className="shrink-0 font-semibold">
            {formatOfferAmount(offer, currency)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function computeOfferSavingsTotal(
  appliedOffers: AppliedOfferSummary[] | undefined,
  promoDiscount = 0,
): number {
  const offersTotal =
    appliedOffers?.reduce((s, o) => s + o.discountAmount, 0) ?? 0;
  return offersTotal + promoDiscount;
}
