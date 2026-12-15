import React from "react";
import { OfferProgressBanner } from "./OfferProgressBanner";
import {
  AppliedOffersSavings,
  computeOfferSavingsTotal,
} from "./AppliedOffersSavings";
import { RewardLadder } from "./RewardLadder";
import {
  BottleCountPill,
  CheckoutPill,
  FreeItemTag,
  PaymentBadges,
  SavingBox,
  summaryBase,
  formatMoney,
  freeItemOfferName,
} from "./CartExtras";
import { Button } from "#root/components/ui/button";
import { Input } from "#root/components/ui/input";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";
import { useMinimalI18n } from "#root/lib/i18n/MinimalI18nContext";

/**
 * Cart item interface
 */
export interface CartPageCartItem {
  id: string;
  name: string;
  price: number;
  /** Original price before discount — present only when the item was discounted */
  originalPrice?: number | null;
  /** How many units of this line an offer made free (e.g. "Buy 2 Get 1") */
  freeQuantity?: number;
  quantity: number;
  imageUrl?: string | null;
  variant?: string | null;
  stock?: number | null;
  available: boolean;
}

/**
 * Cart totals interface
 */
export interface CartPageTotals {
  subtotal: number;
  discount?: number;
  shipping?: number;
  grandTotal: number;
  appliedOffers?: Array<{
    name: string;
    discountAmount: number;
    freeShipping: boolean;
  }>;
}

/**
 * Props for CartPageModernTemplate
 */
export interface CartPageModernTemplateProps {
  items: CartPageCartItem[];
  totals: CartPageTotals;
  isLoading?: boolean;
  isUpdating?: boolean;
  currency?: string;
  onQuantityChange?: (id: string, quantity: number) => void;
  onRemoveItem?: (id: string) => void;
  /**
   * Applies a promo code. Resolves with whether it worked and a message that
   * is always safe to show the shopper (the specific rejection reason on
   * failure, a confirmation of the discount on success).
   */
  onApplyCoupon?: (
    code: string,
  ) => void | Promise<{ success: boolean; message: string }>;
  onProceedToCheckout?: () => void;
  /** Currently applied promo code, if any. */
  appliedCoupon?: { code: string; discountLabel?: string } | null;
  onRemoveCoupon?: () => void;
  /** Message about a code that stopped being valid on its own. */
  couponNotice?: string | null;
  onDismissCouponNotice?: () => void;
  /** Optional extra block shown under the offer banner (minimal template: quick-add chips). */
  extraContent?: React.ReactNode;
}

/**
 * CartPageModernTemplate Component
 *
 * Modern cart page layout with item management and checkout flow
 */
export function CartPageModernTemplate({
  items = [],
  totals,
  isLoading = false,
  isUpdating = false,
  currency = "EGP",
  onQuantityChange,
  onRemoveItem,
  onApplyCoupon,
  onProceedToCheckout,
  appliedCoupon,
  onRemoveCoupon,
  couponNotice,
  onDismissCouponNotice,
  extraContent,
}: CartPageModernTemplateProps) {
  const [couponCode, setCouponCode] = React.useState("");
  const [promoOpen, setPromoOpen] = React.useState(false);
  const [isApplyingCoupon, setIsApplyingCoupon] = React.useState(false);
  const [couponFeedback, setCouponFeedback] = React.useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const { t } = useMinimalI18n();

  const handleApplyCoupon = async () => {
    const code = couponCode.trim();
    if (!code || !onApplyCoupon || isApplyingCoupon) return;

    setCouponFeedback(null);
    onDismissCouponNotice?.();
    setIsApplyingCoupon(true);
    try {
      const result = await onApplyCoupon(code);
      if (result) {
        setCouponFeedback(result);
        // Only clear the field on success, so a typo stays editable.
        if (result.success) setCouponCode("");
      } else {
        setCouponCode("");
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponFeedback(null);
    onDismissCouponNotice?.();
    onRemoveCoupon?.();
  };

  if (isLoading) {
    return (
      <div className='min-h-[60vh] flex items-center justify-center'>
        <ShoppingCart className='w-10 h-10 text-muted-foreground animate-pulse' />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className='min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center'>
        <ShoppingCart className='w-14 h-14 text-muted-foreground/40' />
        <h2 className='text-2xl font-bold'>{t("cart.empty")}</h2>
        <p className='text-muted-foreground'>{t("cart.empty_cta")}</p>
        <Button
          onClick={() => (window.location.href = "/shop")}
          className='mt-2'>
          {t("cart.continue_shopping")}
        </Button>
      </div>
    );
  }

  const totalSavings = computeOfferSavingsTotal(
    totals.appliedOffers,
    totals.discount ?? 0,
  );

  const cartSubtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartQuantity = items.reduce((s, i) => s + i.quantity, 0);
  const appliedOffers = totals.appliedOffers ?? [];
  const base = summaryBase(items, currency);
  const hasFreeShipping = appliedOffers.some((o) => o.freeShipping);
  const freeOfferName = freeItemOfferName(appliedOffers);
  const originalTotal = items.reduce(
    (sum, i) => sum + (i.originalPrice ?? i.price) * i.quantity,
    0,
  );
  const showOriginalTotal = originalTotal > totals.grandTotal + 0.001;
  const savedAmount = showOriginalTotal
    ? originalTotal - totals.grandTotal
    : totalSavings;

  return (
    <>
    <div className='min-h-screen bg-[#f5f3ef] pb-24 sm:pb-0'>
      <div className='max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-12'>

        {/* ── Page heading ───────────────────────────────── */}
        <h1 className='text-[22px] leading-[1.1] sm:text-4xl font-extrabold uppercase tracking-tight mb-3.5 sm:mb-5'>
          {t("cart.title") || "Shopping Cart"}
          <BottleCountPill count={cartQuantity} />
        </h1>

        {/* Reward ladder (progress toward the next offer) + quick-add chips */}
        <RewardLadder
          items={items}
          appliedOffers={appliedOffers}
          currency={currency}>
          {extraContent}
        </RewardLadder>

        <div className='lg:grid lg:grid-cols-[1fr_380px] lg:gap-12'>
          {/* ── Items list ─────────────────────────────────── */}
          <div>
            {/* Items */}
            <div className='space-y-3 pt-4'>
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-[18px] sm:rounded-2xl border bg-white p-3 sm:p-4 transition-opacity ${(item.freeQuantity ?? 0) > 0 ? "border-emerald-200 bg-emerald-50/40" : "border-stone-200"} ${isUpdating ? "opacity-50 pointer-events-none" : ""}`}>
                  {/* Mobile */}
                  <div className='flex gap-3 sm:hidden'>
                    <div className='w-[72px] h-[72px] shrink-0 bg-muted rounded-[14px] overflow-hidden border'>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <div className='w-full h-full flex items-center justify-center'>
                          <ShoppingCart className='w-5 h-5 text-muted-foreground/30' />
                        </div>
                      )}
                    </div>
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <p className='font-semibold text-[15px] leading-snug'>
                            {item.name}
                          </p>
                          {item.variant && (
                            <p className='text-xs text-muted-foreground mt-0.5'>
                              {item.variant}
                            </p>
                          )}
                          {(item.freeQuantity ?? 0) > 0 && (
                            <FreeItemTag offerName={freeOfferName} />
                          )}
                          <div className='flex items-center gap-1.5 mt-1 flex-wrap'>
                            {item.originalPrice != null && item.originalPrice > item.price && (
                              <span className='text-xs text-muted-foreground line-through'>
                                {formatMoney(currency, item.originalPrice)}
                              </span>
                            )}
                            {/* Per-unit price is only shown when it isn't already
                                identical to the line total below (qty > 1) —
                                otherwise it just repeats the same number. */}
                            {item.quantity > 1 && (
                              <span className={`text-sm ${item.originalPrice != null && item.originalPrice > item.price ? "text-red-500 font-semibold" : "text-muted-foreground"}`}>
                                {formatMoney(currency, item.price)}
                              </span>
                            )}
                            {item.originalPrice != null && item.originalPrice > item.price && (
                              <span className='text-[10px] bg-red-100 text-red-600 font-semibold px-1.5 py-0.5 rounded'>
                                -{Math.round((1 - item.price / item.originalPrice) * 100)}%
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type='button'
                          onClick={() => onRemoveItem?.(item.id)}
                          disabled={isUpdating}
                          aria-label='Remove item'
                          className='shrink-0 p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-colors'>
                          <Trash2 className='w-4 h-4' />
                        </button>
                      </div>
                      {/* Quantity and line total stack vertically on phone —
                          side by side overflowed the card at narrow widths. */}
                      <div className='flex flex-col gap-2 mt-3'>
                        <div className='inline-flex items-center rounded-full bg-stone-100 self-start'>
                          <button
                            type='button'
                            onClick={() =>
                              onQuantityChange?.(
                                item.id,
                                Math.max(1, item.quantity - 1),
                              )
                            }
                            disabled={isUpdating || item.quantity <= 1}
                            aria-label='Decrease quantity'
                            className='w-9 h-9 flex items-center justify-center hover:bg-stone-200 transition-colors rounded-full disabled:opacity-40'>
                            <Minus className='w-3.5 h-3.5' />
                          </button>
                          <span className='w-10 text-center text-sm font-semibold'>
                            {item.quantity}
                          </span>
                          <button
                            type='button'
                            onClick={() =>
                              onQuantityChange?.(item.id, item.quantity + 1)
                            }
                            disabled={
                              isUpdating ||
                              (item.stock != null &&
                                item.quantity >= item.stock)
                            }
                            aria-label='Increase quantity'
                            className='w-9 h-9 flex items-center justify-center hover:bg-stone-200 transition-colors rounded-full disabled:opacity-40'>
                            <Plus className='w-3.5 h-3.5' />
                          </button>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-xs text-muted-foreground'>
                            {t("cart.total") || "Total"}
                          </span>
                          {item.freeQuantity && item.freeQuantity >= item.quantity ? (
                            <p className='font-bold text-emerald-600 uppercase tracking-wide'>
                              {t("cart.free") || "Free"}
                            </p>
                          ) : item.freeQuantity && item.freeQuantity > 0 ? (
                            <p className='font-bold'>
                              {formatMoney(currency, (item.price * (item.quantity - item.freeQuantity)))}
                              <span className='ms-1 text-[10px] text-emerald-600 font-semibold'>
                                ({item.freeQuantity} {t("cart.free") || "free"})
                              </span>
                            </p>
                          ) : (
                            <p className='font-bold'>
                              {formatMoney(currency, (item.price * item.quantity))}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop */}
                  <div className='hidden sm:grid grid-cols-[1fr_160px_110px_40px] gap-4 items-center'>
                    {/* Product info */}
                    <div className='flex items-center gap-4'>
                      <div className='w-20 h-20 shrink-0 bg-muted rounded-xl overflow-hidden border'>
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <div className='w-full h-full flex items-center justify-center'>
                            <ShoppingCart className='w-5 h-5 text-muted-foreground/30' />
                          </div>
                        )}
                      </div>
                      <div className='min-w-0'>
                        <p className='font-semibold'>{item.name}</p>
                        {item.variant && (
                          <p className='text-xs text-muted-foreground mt-0.5'>
                            {item.variant}
                          </p>
                        )}
                        {(item.freeQuantity ?? 0) > 0 && (
                          <FreeItemTag offerName={freeOfferName} />
                        )}
                        <div className='flex items-center gap-1.5 mt-1 flex-wrap'>
                          {item.originalPrice != null && item.originalPrice > item.price && (
                            <span className='text-xs text-muted-foreground line-through'>
                              {formatMoney(currency, item.originalPrice)}
                            </span>
                          )}
                          <span className={`text-sm ${item.originalPrice != null && item.originalPrice > item.price ? "text-red-500 font-semibold" : "text-muted-foreground"}`}>
                            {formatMoney(currency, item.price)} {t("checkout.each") || "each"}
                          </span>
                          {item.originalPrice != null && item.originalPrice > item.price && (
                            <span className='text-[10px] bg-red-100 text-red-600 font-semibold px-1.5 py-0.5 rounded'>
                              -{Math.round((1 - item.price / item.originalPrice) * 100)}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity stepper */}
                    <div className='flex justify-center'>
                      <div className='inline-flex items-center rounded-full bg-stone-100'>
                        <button
                          type='button'
                          onClick={() =>
                            onQuantityChange?.(
                              item.id,
                              Math.max(1, item.quantity - 1),
                            )
                          }
                          disabled={isUpdating || item.quantity <= 1}
                          aria-label='Decrease quantity'
                          className='w-9 h-9 flex items-center justify-center hover:bg-stone-200 transition-colors rounded-full disabled:opacity-40'>
                          <Minus className='w-3.5 h-3.5' />
                        </button>
                        <span className='w-10 text-center text-sm font-semibold'>
                          {item.quantity}
                        </span>
                        <button
                          type='button'
                          onClick={() =>
                            onQuantityChange?.(item.id, item.quantity + 1)
                          }
                          disabled={
                            isUpdating ||
                            (item.stock != null && item.quantity >= item.stock)
                          }
                          aria-label='Increase quantity'
                          className='w-9 h-9 flex items-center justify-center hover:bg-stone-200 transition-colors rounded-full disabled:opacity-40'>
                          <Plus className='w-3.5 h-3.5' />
                        </button>
                      </div>
                    </div>

                    {/* Line total */}
                    <div className='text-right'>
                      {item.freeQuantity && item.freeQuantity > 0 ? (
                        <>
                          <p className='text-xs text-muted-foreground line-through'>
                            {formatMoney(currency, (item.price * item.quantity))}
                          </p>
                          {item.freeQuantity >= item.quantity ? (
                            <p className='font-bold text-emerald-600 uppercase tracking-wide'>
                              {t("cart.free") || "Free"}
                            </p>
                          ) : (
                            <>
                              <p className='font-bold'>
                                {formatMoney(currency, (item.price * (item.quantity - item.freeQuantity)))}
                              </p>
                              <p className='text-[10px] text-emerald-600 font-semibold'>
                                {item.freeQuantity} {t("cart.free") || "free"}
                              </p>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          {item.originalPrice != null && item.originalPrice > item.price && (
                            <p className='text-xs text-muted-foreground line-through'>
                              {formatMoney(currency, (item.originalPrice * item.quantity))}
                            </p>
                          )}
                          <p className={`font-bold ${item.originalPrice != null && item.originalPrice > item.price ? "text-red-500" : ""}`}>
                            {formatMoney(currency, (item.price * item.quantity))}
                          </p>
                        </>
                      )}
                    </div>

                    {/* Remove */}
                    <button
                      type='button'
                      onClick={() => onRemoveItem?.(item.id)}
                      disabled={isUpdating}
                      aria-label='Remove item'
                      className='justify-self-end p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-colors'>
                      <Trash2 className='w-4 h-4' />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Order Summary ──────────────────────────────── */}
          <div className='mt-8 lg:mt-0 lg:sticky lg:top-6 lg:self-start'>
            <div className='rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-sm'>
              <h2 className='font-extrabold text-[13px] sm:text-base uppercase tracking-widest'>
                {t("cart.order_summary") || "Order Summary"}
              </h2>

              <div className='space-y-2.5 sm:space-y-3 text-[13px] sm:text-sm'>
                {/* Starts from the regular price, then the sale reduction */}
                {base.saleDiscount > 0 ? (
                  <>
                    <div className='flex justify-between items-baseline'>
                      <span>
                        Regular price{" "}
                        <span className='text-sm text-muted-foreground'>
                          ({base.regularDetail ?? `${cartQuantity} ${cartQuantity === 1 ? "bottle" : "bottles"}`})
                        </span>
                      </span>
                      <span className='font-semibold'>
                        {formatMoney(currency, base.regularTotal)}
                      </span>
                    </div>
                    <div className='flex justify-between items-baseline text-emerald-700'>
                      <span>
                        Sale
                        {base.saleDetail && (
                          <span className='text-sm text-muted-foreground'> ({base.saleDetail})</span>
                        )}
                      </span>
                      <span className='font-semibold'>
                        −{formatMoney(currency, base.saleDiscount)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className='flex justify-between items-baseline'>
                    <span>
                      {t("cart.subtotal") || "Subtotal"}{" "}
                      <span className='text-sm text-muted-foreground'>
                        ({cartQuantity} {cartQuantity === 1 ? "bottle" : "bottles"})
                      </span>
                    </span>
                    <span className='font-semibold'>
                      {formatMoney(currency, totals.subtotal)}
                    </span>
                  </div>
                )}

                {/* Promo code discount */}
                {totals.discount !== undefined && totals.discount > 0 && (
                  <div className='flex justify-between text-red-600'>
                    <span className='font-medium'>
                      {t("cart.discount") || "Discount"}
                    </span>
                    <span className='font-semibold'>
                      -{currency}
                      {totals.discount.toFixed(2)}
                    </span>
                  </div>
                )}

                <AppliedOffersSavings
                  appliedOffers={appliedOffers}
                  currency={currency}
                />

                {/* Shipping */}
                {hasFreeShipping && (
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>
                      {t("cart.shipping") || "Shipping"}
                    </span>
                    <span className='font-semibold text-emerald-700'>FREE</span>
                  </div>
                )}
                {!hasFreeShipping && totals.shipping !== undefined && (
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>
                      {t("cart.shipping") || "Shipping"}
                    </span>
                    <span className='font-semibold'>
                      {totals.shipping === 0
                        ? t("cart.free") || "Free"
                        : `${currency}${totals.shipping.toFixed(2)}`}
                    </span>
                  </div>
                )}
              </div>

              {/* Promo code — collapsed until asked for */}
              <div>
                <button
                  type='button'
                  onClick={() => setPromoOpen((o) => !o)}
                  aria-expanded={promoOpen || !!appliedCoupon}
                  className='inline-flex items-center gap-1 text-[15px] underline underline-offset-4 decoration-stone-300 hover:decoration-stone-600'>
                  Have a promo code?
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${promoOpen || appliedCoupon ? "rotate-180" : ""}`}
                  />
                </button>
                {(promoOpen || !!appliedCoupon || !!couponFeedback || !!couponNotice) && (
                  <div className='pt-3'>
        <div className='flex items-center gap-2'>
          <div className='flex gap-2 flex-1 w-full sm:w-auto items-center'>
            <Input
              placeholder={t("cart.enter_code") || "Enter coupon code"}
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value);
                if (couponFeedback) setCouponFeedback(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApplyCoupon();
              }}
              disabled={isUpdating || isApplyingCoupon}
              aria-invalid={couponFeedback?.success === false}
              aria-describedby='promo-code-feedback'
              className={`flex-1 text-sm ${
                couponFeedback && !couponFeedback.success
                  ? "border-red-300 focus-visible:ring-red-300"
                  : ""
              }`}
            />
            <Button
              variant='primary'
              onClick={handleApplyCoupon}
              disabled={isUpdating || isApplyingCoupon || !couponCode.trim()}
              className='shrink-0 font-bold tracking-wide'>
              {isApplyingCoupon
                ? t("cart.checking") || "Checking…"
                : t("cart.apply") || "Apply"}
            </Button>
          </div>
        </div>

        <div id='promo-code-feedback' aria-live='polite'>
          {/* A code that stopped being valid on its own (cart edited,
              code expired between visits, etc.) */}
          {couponNotice && (
            <p className='text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-md px-3 py-2 mt-3'>
              {couponNotice}
            </p>
          )}

          {couponFeedback && (
            <p
              className={`text-xs mt-2 ${
                couponFeedback.success ? "text-green-600" : "text-red-600"
              }`}>
              {couponFeedback.message}
            </p>
          )}
        </div>

        {/* Currently applied code, with a way to remove it */}
        {appliedCoupon && (
          <div className='flex items-center justify-between gap-3 mt-3 px-3 py-2 rounded-md bg-green-50 border border-green-100'>
            <p className='text-xs text-green-700 min-w-0'>
              <span className='font-semibold'>{appliedCoupon.code}</span>
              {appliedCoupon.discountLabel
                ? ` — ${appliedCoupon.discountLabel}`
                : ""}
              {totals.discount != null && totals.discount > 0
                ? ` · saving ${currency}${totals.discount.toFixed(2)}`
                : ""}
            </p>
            {onRemoveCoupon && (
              <button
                type='button'
                onClick={handleRemoveCoupon}
                className='text-[11px] font-medium uppercase tracking-wide text-green-700 hover:text-green-900 underline shrink-0'>
                Remove
              </button>
            )}
          </div>
        )}
      </div>
                )}
              </div>

              {/* Total */}
              <div className='border-t pt-4 flex justify-between items-baseline gap-3 font-extrabold text-[15px] sm:text-lg'>
                <span className='uppercase tracking-wide'>
                  {t("cart.total") || "Total"}
                </span>
                <span className='flex flex-wrap items-baseline justify-end gap-x-2'>
                  {showOriginalTotal && (
                    <span className='text-base font-bold text-red-600 line-through'>
                      {formatMoney(currency, originalTotal)}
                    </span>
                  )}
                  <span>{formatMoney(currency, totals.grandTotal)}</span>
                </span>
              </div>

              <SavingBox amount={savedAmount} currency={currency} />

              {/* Checkout — hidden on mobile (sticky bar handles it) */}
              <CheckoutPill
                className='hidden sm:flex'
                label={t("cart.checkout") || "Checkout"}
                total={totals.grandTotal}
                currency={currency}
                onClick={onProceedToCheckout}
                disabled={isUpdating || items.length === 0}
              />

              <PaymentBadges />

              <a
                href='/shop'
                className='flex items-center justify-center gap-2 pt-1 text-xs text-muted-foreground hover:text-foreground'>
                <ArrowLeft className='w-3.5 h-3.5' />
                {t("cart.continue_shopping") || "Continue Shopping"}
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>

    {/* ── Mobile sticky checkout bar: floating card, one caption + the button ── */}
    <div className='sm:hidden fixed bottom-15 inset-x-2.5 z-40 rounded-[22px] border border-[#ecebe6] bg-white p-2 shadow-[0_16px_36px_-10px_rgba(28,25,23,0.35)]'>
      {(hasFreeShipping || savedAmount > 0) && (
        <p className='mb-1.5 text-center text-xs text-stone-700'>
          {hasFreeShipping && 'Free shipping'}
          {hasFreeShipping && savedAmount > 0 && ' · '}
          {savedAmount > 0 && (
            <>
              You save{' '}
              <em className='font-semibold not-italic text-emerald-700'>
                {formatMoney(currency, savedAmount)}
              </em>
            </>
          )}
        </p>
      )}
      <CheckoutPill
        label={t("cart.checkout") || "Checkout"}
        total={totals.grandTotal}
        currency={currency}
        onClick={onProceedToCheckout}
        disabled={isUpdating || items.length === 0}
      />
    </div>
    </>
  );
}
