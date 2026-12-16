import type React from "react";
import { useState, useRef, useCallback, useEffect } from "react";
import {
  PRODUCT_MAIN_SIZES,
  uploadSrcSet,
} from "#root/shared/utils/image-sources";
import { VariantSelector } from "#root/components/shop/VariantSelector";
import { Button } from "#root/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#root/components/ui/tabs";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "#root/components/ui/accordion";
import type {
  ProductPageProduct,
  ProductImage,
} from "./ProductPageModernSplit";
import type { FeaturedProduct } from "../home/HomeFeaturedProducts";
import type { CategoryProductGroup } from "#root/pages/featured/products/@productId/+Page";
import { showCartToast, flyToCart } from "#root/components/ui/cart-toast";
import {
  ShoppingCart,
  Heart,
  Star,
  StarHalf,
  Plus,
  Minus,
  Share2,
  Facebook,
  Twitter,
  Link as LinkIcon,
  Mail,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Eye,
  Banknote,
  Undo2,
  Truck,
} from "lucide-react";
import { useMinimalI18n } from "#root/lib/i18n/MinimalI18nContext";
import { useCart } from "#root/lib/context/CartContext";
import { useTracking } from "#root/frontend/contexts/TrackingContext";
import { trackAddToCartEvent } from "#root/frontend/tracking/add-to-cart-event";
import { useLayoutSettings } from "#root/frontend/contexts/LayoutSettingsContext";
import { Link } from "#root/components/utils/Link";
import { getProductUrl } from "#root/lib/utils/route-helpers";
import { STORE_CURRENCY } from "#root/shared/config/branding";
import { trpc } from "#root/shared/trpc/client";
import { toast } from "sonner";
import { useWishlist } from "#root/lib/hooks/useWishlist";
import { cn } from "#root/lib/utils";
import { getStoreOwnerId } from "#root/shared/config/store";
import type { HomepageContent } from "#root/shared/types/homepage-content";
import { navigate } from "vike/client/router";
import { buildInfoBoxes, splitNotes } from "#root/shared/product-page/info-boxes";
import { formatMoney } from "#root/components/template-system/cartPage/CartExtras";

/* ═══════════════════════════════════════════════════════════════════
   Props
   ═══════════════════════════════════════════════════════════════════ */

export interface ProductPageMinimalProps {
  product?: ProductPageProduct;
  relatedProducts?: FeaturedProduct[];
  categoryGroups?: CategoryProductGroup[];
  allProducts?: FeaturedProduct[];
  showWishlist?: boolean;
  showSocialShare?: boolean;
  isLoading?: boolean;
  onAddToCart?: (
    product: ProductPageProduct,
    selectedOptions?: Record<string, string>,
  ) => void;
  onAddToWishlist?: (product: ProductPageProduct) => void;
  onImageClick?: (imageUrl: string, index: number) => void;
  className?: string;
}

/* ═══════════════════════════════════════════════════════════════════
   Main Component
   ═══════════════════════════════════════════════════════════════════ */

export function ProductPageMinimal({
  product,
  relatedProducts,
  categoryGroups,
  allProducts,
  showWishlist = true,
  isLoading = false,
  onAddToCart,
  onAddToWishlist,
  onImageClick,
  className = "",
}: ProductPageMinimalProps) {
  const { toggle: toggleWishlist, isWishlisted } = useWishlist();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [selectedAddOns, setSelectedAddOns] = useState<Set<string>>(new Set());
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, string>
  >({});
  const mainImageRef = useRef<HTMLImageElement>(null);
  const addToCartBtnRef = useRef<HTMLButtonElement>(null);
  const { t, locale } = useMinimalI18n();
  const [pageContent, setPageContent] = useState<{
    shippingText?: string;
    shippingTextAr?: string;
    returnsText?: string;
    returnsTextAr?: string;
    faqs?: Array<{ question: string; questionAr?: string; answer: string; answerAr?: string }>;
    trustNotes?: Array<{ text: string; textAr?: string }>;
    nudgeText?: string;
    nudgeTextAr?: string;
  } | null>(null);

  useEffect(() => {
    trpc.settings.getProductPageContent
      .query()
      .then((res) => {
        if (res.success) setPageContent(res.result);
      })
      .catch(() => {
        /* fall back to defaults below */
      });
  }, []);
  const isAr = locale === "ar";
  const layoutSettings = useLayoutSettings();
  const { addItem, items: cartItems } = useCart();
  const { trackEvent } = useTracking();

  /* ── CMS carousel title ── */
  const [carouselTitle, setCarouselTitle] = useState("");
  /** Strikethrough map: variantName → values that should show line-through */
  const [strikethroughMap, setStrikethroughMap] = useState<Record<string, string[]>>({});

  /* ── Sticky Add to Cart bar: shows once the main Add to Cart button scrolls out of view ── */
  const [showStickyCart, setShowStickyCart] = useState(false);
  useEffect(() => {
    const btn = addToCartBtnRef.current;
    if (!btn) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setShowStickyCart(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(btn);
    return () => observer.disconnect();
  }, [product?.id]);
  const cartQtyForProduct =
    cartItems.find((i) => i.id === product?.id)?.quantity ?? 0;

  useEffect(() => {
    const merchantId = getStoreOwnerId();
    trpc.homepage.getContent
      .query({ merchantId, templateId: "landing-minimal" })
      .then((res) => {
        if (res.success && res.result) {
          const c = res.result as HomepageContent;
          const title = isAr
            ? (c.productCarouselTitleAr || c.productCarouselTitle || "")
            : (c.productCarouselTitle || "");
          setCarouselTitle(title);
        }
      })
      .catch(() => {});
  }, [isAr]);

  /* ── Fetch variant presets for auto-select defaults + strikethrough ── */
  useEffect(() => {
    if (!product?.variants?.length) return;
    trpc.settings.getVariantPresets
      .query()
      .then((res) => {
        if (!res.success || !Array.isArray(res.result)) return;
        const presets = res.result as unknown as Array<{
          id: string;
          name: string;
          values: string[];
          defaultValue?: string;
          strikethroughValues?: string[];
        }>;

        // Build strikethrough map from presets
        const stMap: Record<string, string[]> = {};
        for (const preset of presets) {
          if (preset.strikethroughValues?.length) {
            stMap[preset.name] = preset.strikethroughValues;
          }
        }

        // Apply product-level overrides — remove values the admin has explicitly
        // un-strikethrough'd on this specific product
        for (const variant of product.variants || []) {
          const currentValues = stMap[variant.name];
          if (!currentValues) continue;
          const overriddenValues = variant.values
            .filter((v) => v.enabledOverride === true)
            .map((v) => v.value);
          if (overriddenValues.length > 0) {
            const filtered = currentValues.filter(
              (sv) => !overriddenValues.includes(sv),
            );
            if (filtered.length === 0) {
              delete stMap[variant.name];
            } else {
              stMap[variant.name] = filtered;
            }
          }
        }

        setStrikethroughMap(stMap);

        // Auto-select default values (only if not already selected)
        setSelectedVariants((prev) => {
          const updated = { ...prev };
          for (const variant of product.variants || []) {
            if (!updated[variant.name]) {
              const preset = presets.find(
                (p) => p.name.toLowerCase() === variant.name.toLowerCase(),
              );
              const valueStrings = variant.values.map((v) => v.value);
              if (preset?.defaultValue && valueStrings.includes(preset.defaultValue)) {
                updated[variant.name] = preset.defaultValue;
              }
            }
          }
          return updated;
        });
      })
      .catch(() => {});
  }, [product?.variants]);

  /* ── "Best Layered With" products ──
     Strictly the products the admin hand-picked for this product. When the
     admin hasn't picked any, the accordion shows a "stay tuned" note instead
     of falling back to automatic category suggestions. */
  const mergedCategoryProducts: FeaturedProduct[] = product?.bestLayeredWith ?? [];

  const toggleAddOn = useCallback((productId: string) => {
    setSelectedAddOns((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }, []);

  /* ── Loading skeleton ── */
  if (isLoading || !product) {
    return (
      <div className={`min-h-screen bg-white ${className}`}>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='flex gap-2 mb-8'>
            <div className='h-4 w-12 bg-stone-100 animate-pulse' />
            <div className='h-4 w-4 bg-stone-100 animate-pulse' />
            <div className='h-4 w-12 bg-stone-100 animate-pulse' />
            <div className='h-4 w-4 bg-stone-100 animate-pulse' />
            <div className='h-4 w-32 bg-stone-100 animate-pulse' />
          </div>
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-12'>
            <div className='aspect-square bg-stone-100 animate-pulse' />
            <div className='space-y-6 pt-4'>
              <div className='h-8 w-3/4 bg-stone-100 animate-pulse' />
              <div className='h-6 w-1/4 bg-stone-100 animate-pulse' />
              <div className='h-4 w-full bg-stone-100 animate-pulse' />
              <div className='h-4 w-5/6 bg-stone-100 animate-pulse' />
              <div className='h-12 w-full bg-stone-100 animate-pulse mt-8' />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const maxQty = Math.min(product.stock || 99, 99);
  const incrementQty = () => setQuantity((q) => Math.min(q + 1, maxQty));
  const decrementQty = () => setQuantity((q) => Math.max(q - 1, 1));

  const images = product.images || [
    { url: product.imageUrl || "", isPrimary: true },
  ];
  const hasDiscount =
    product.discountPrice &&
    typeof product.discountPrice === "number" &&
    product.discountPrice < product.price;

  const allVariantsSelected =
    !product.variants?.length ||
    product.variants.every((v) => selectedVariants[v.name]);

  // Compute display price including selected variant modifiers
  const displayPrice = (() => {
    const base = hasDiscount ? (product.discountPrice as number) : product.price;
    const modifierSum = (product.variants ?? []).reduce((sum, variant) => {
      const selectedValue = selectedVariants[variant.name];
      if (!selectedValue) return sum;
      const option = variant.values.find((v) => v.value === selectedValue);
      return sum + (option?.priceModifier ?? 0);
    }, 0);
    return base + modifierSum;
  })();

  const addProductToCart = (): boolean => {
    if (!product?.available) return false;

    const success = addItem(
      {
        id: product.id,
        name: product.name,
        price: displayPrice,
        stock: product.stock,
        imageUrl: product.imageUrl,
        categoryName: product.categoryName ?? undefined,
        available: product.available,
      },
      quantity,
      selectedVariants,
    );

    if (success) {
      trackAddToCartEvent(trackEvent, {
        id: product.id,
        name: product.name,
        price: displayPrice,
        quantity,
        categoryName: product.categoryName,
      });
    }

    // Also add selected add-on products from inline carousels
    if (selectedAddOns.size > 0) {
      const allCategoryProducts = [
        ...mergedCategoryProducts,
        ...(categoryGroups?.flatMap((g) => g.products) ?? []),
      ];
      for (const addOnId of selectedAddOns) {
        const addOn = allCategoryProducts.find((p) => p.id === addOnId);
        if (addOn) {
          const addOnPrice =
            addOn.discountPrice != null &&
            Number(addOn.discountPrice) < addOn.price
              ? Number(addOn.discountPrice)
              : addOn.price;
          const addOnSuccess = addItem(
            {
              id: addOn.id,
              name: addOn.name,
              price: addOnPrice,
              stock: addOn.stock || 99,
              imageUrl: addOn.imageUrl,
              categoryName: addOn.categoryName || undefined,
              available: (addOn.stock || 0) > 0,
            },
            1,
            {},
          );
          if (addOnSuccess) {
            trackAddToCartEvent(trackEvent, {
              id: addOn.id,
              name: addOn.name,
              price: addOnPrice,
              categoryName: addOn.categoryName,
            });
          }
        }
      }
      setSelectedAddOns(new Set());
    }

    showCartToast({
      name: product.name,
      price: displayPrice,
      imageUrl: product.imageUrl || "",
    });

    return true;
  };

  const handleAddToCart = () => {
    if (!product?.available) return;

    flyToCart(
      addToCartBtnRef.current,
      images[selectedImage]?.url || product.imageUrl || "",
    );

    addProductToCart();
  };

  const handleBuyNow = () => {
    if (!product?.available || !allVariantsSelected) return;

    const success = addProductToCart();
    if (success) {
      navigate("/checkout");
    }
  };

  const handleImageClick = (index: number) => {
    setSelectedImage(index);
    if (onImageClick) {
      onImageClick(images[index]?.url || "", index);
    }
  };

  // Bottom carousel: use allProducts or fall back to relatedProducts
  const bottomCarouselProducts = (
    allProducts && allProducts.length > 0 ? allProducts : relatedProducts || []
  ).filter((p) => p.id !== product.id);

  const DISPLAY = { fontFamily: "var(--font-heading, 'Poppins', sans-serif)" };
  const info = product.fragranceInfo;
  const pick = (en?: string, ar?: string) => (isAr && ar?.trim() ? ar : en);
  const gender = pick(info?.gender, info?.genderAr);
  const insp = product.inspiredBy;
  const ingredients = pick(info?.ingredients, info?.ingredientsAr);
  const stripText = isAr
    ? "شحن مجاني عند شراء قطعتين أو أكثر"
    : "Free shipping on 2+ bottles";
  const nudge = isAr
    ? pageContent?.nudgeTextAr || pageContent?.nudgeText
    : pageContent?.nudgeText;
  const boxes = buildInfoBoxes(product.fragranceInfo, isAr);
  const layers = [
    {
      key: "top",
      label: isAr ? "المقدمة · أول دقائق" : "Top · first minutes",
      notes: splitNotes(pick(info?.topNotes, info?.topNotesAr)).map((n) => toSimpleText(n) ?? n),
      bg: "bg-[#e7f6ee] max-w-[78%]",
    },
    {
      key: "middle",
      label: isAr ? "القلب · لب العطر" : "Middle · the heart",
      notes: splitNotes(pick(info?.middleNotes, info?.middleNotesAr)).map((n) => toSimpleText(n) ?? n),
      bg: "bg-[#f6e9d6] max-w-[89%]",
    },
    {
      key: "base",
      label: isAr ? "القاعدة · ما يبقى" : "Base · what stays",
      notes: splitNotes(pick(info?.baseNotes, info?.baseNotesAr)).map((n) => toSimpleText(n) ?? n),
      bg: "bg-[#e6dfd6]",
    },
  ].filter((l) => l.notes.length > 0);
  const story = pick(info?.about, info?.aboutAr) || product.description || "";
  const tagline = pick(info?.tagline, info?.taglineAr);
  const badges = info?.badges ?? [];
  const faqs =
    pageContent?.faqs && pageContent.faqs.length > 0
      ? pageContent.faqs
      : [
          {
            question: "How long does it last?",
            questionAr: "كم يدوم العطر؟",
            answer: info?.longevity || "Varies by skin type.",
            answerAr: (info?.longevityAr || info?.longevity) || "يختلف حسب نوع البشرة.",
          },
          {
            question: "Can I return this?",
            questionAr: "هل يمكنني الإرجاع؟",
            answer: "Yes, free exchanges for all orders.",
            answerAr: "نعم، استبدال مجاني لجميع الطلبات.",
          },
        ];
  const unitPrice = (p: FeaturedProduct) =>
    p.discountPrice != null && Number(p.discountPrice) < p.price
      ? Number(p.discountPrice)
      : p.price;
  const addLayerProduct = (p: FeaturedProduct) => {
    const ok = addItem(
      {
        id: p.id,
        name: p.name,
        price: unitPrice(p),
        stock: p.stock || 99,
        imageUrl: p.imageUrl,
        categoryName: p.categoryName || undefined,
        available: (p.stock || 0) > 0,
      },
      1,
      {},
    );
    if (ok) {
      trackAddToCartEvent(trackEvent, {
        id: p.id,
        name: p.name,
        price: unitPrice(p),
        categoryName: p.categoryName,
      });
      showCartToast({ name: p.name, price: unitPrice(p), imageUrl: p.imageUrl || "" });
    }
  };
  const tabTrigger =
    "min-h-11 flex-none rounded-full border-[1.5px] border-[#dcd9d2] bg-white px-4 text-[12.5px] sm:text-[13.5px] font-semibold text-[#1c1917] shadow-none data-[state=active]:border-[#1c1917] data-[state=active]:bg-[#1c1917] data-[state=active]:text-white data-[state=active]:shadow-none";
  const tabPanel =
    "mt-0 rounded-[18px] border border-[#ecebe6] bg-white p-4 text-[13px] sm:text-[14.5px] leading-[1.6] text-[#44403c]";
  const assureIcon = (text: string) => {
    const l = text.toLowerCase();
    if (/cash|دفع|كاش/.test(l)) return Banknote;
    if (/return|exchange|استبدال|إرجاع|ارجاع/.test(l)) return Undo2;
    if (/ship|deliver|شحن|توصيل/.test(l)) return Truck;
    return Check;
  };
  const h2 = "mb-3 text-[17px] sm:text-[19px] font-bold leading-[1.2] tracking-[-0.02em]";

  return (
    <div
      className={`product-page-minimal bg-[#f6f5f1] pb-7 text-[#1c1917] ${className}`}>
      {/* ── Moving strip under the header ── */}
      <div
        role='note'
        aria-label={stripText}
        className='overflow-hidden bg-[#1c1917] py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white lg:py-3 lg:text-xs'
        style={DISPLAY}>
        <div
          aria-hidden='true'
          className='flex w-max animate-[pb-fd_36s_linear_infinite] motion-reduce:animate-none'>
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className='inline-flex flex-none items-center gap-2 whitespace-nowrap pe-9'>
              <Truck className='h-[15px] w-[15px] text-[#6ee7c5]' />
              {stripText}
            </span>
          ))}
        </div>
      </div>

      {/* ── Hero: picture + buy block ── */}
      <section className='bg-gradient-to-b from-[#e9e6df] to-[#f6f5f1] lg:bg-none'>
        <div className='mx-auto grid max-w-[1180px] gap-0 px-4 lg:grid-cols-2 lg:items-start lg:gap-10 lg:px-6 lg:pt-6'>
          <div className='min-w-0 lg:sticky lg:top-[90px]'>
            <div className='relative -mx-4 h-[min(78vw,340px)] lg:mx-0 lg:h-auto lg:aspect-square lg:overflow-hidden lg:rounded-3xl lg:bg-[#ebe8e1]'>
              <img
                ref={mainImageRef}
                sizes={PRODUCT_MAIN_SIZES}
                srcSet={uploadSrcSet(images[selectedImage]?.url || product.imageUrl)}
                src={images[selectedImage]?.url || product.imageUrl}
                fetchPriority='high'
                alt={product.name}
                className='block h-full w-full object-contain mix-blend-multiply'
              />
              {product.available && (
                <span
                  className={cn(
                    "absolute start-4 top-3 rounded-full bg-white px-[9px] py-[3px] text-[11.5px] font-semibold leading-[1.4] text-[#1c1917] shadow-[0_1px_3px_rgba(0,0,0,0.14)]",
                    product.badgeText && "animate-badge-pop",
                  )}
                  style={
                    product.badgeText
                      ? {
                          backgroundColor: product.badgeColor || undefined,
                          color: product.badgeTextColor || undefined,
                        }
                      : undefined
                  }>
                  {product.badgeText || t("new") || "New"}
                </span>
              )}
              {showWishlist && (
                <button
                  type='button'
                  onClick={() => toggleWishlist(product.id)}
                  aria-pressed={wishlisted}
                  aria-label={
                    wishlisted ? t("removed_from_wishlist") : t("added_to_wishlist")
                  }
                  className={cn(
                    "absolute end-4 top-2.5 z-[2] flex h-10 w-10 sm:h-[46px] sm:w-[46px] items-center justify-center rounded-full border bg-white",
                    wishlisted
                      ? "border-[#f3c9cf] text-[#c0182d]"
                      : "border-[#ecebe6] text-[#1c1917]",
                  )}>
                  <Heart
                    className={cn("h-[21px] w-[21px]", wishlisted && "fill-current")}
                  />
                </button>
              )}
            </div>
            {images.length > 1 && (
              <div className='mt-2 flex gap-2 overflow-x-auto pb-1'>
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type='button'
                    onClick={() => handleImageClick(idx)}
                    className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all ${
                      idx === selectedImage
                        ? "border-[#1c1917]"
                        : "border-transparent opacity-60 hover:opacity-90"
                    }`}>
                    <img
                      src={img.url}
                      alt={`${product.name} view ${idx + 1}`}
                      className='h-full w-full object-cover'
                      loading='lazy'
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className='min-w-0 pb-[18px] pt-1'>
            {gender && (
              <p
                className='text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0a7f55]'
                style={DISPLAY}>
                {isAr ? `لـ ${gender}` : `For ${gender}`}
              </p>
            )}
            <h1
              className='mt-1.5 text-[24px] sm:text-[28px] font-extrabold uppercase leading-[1.05] tracking-[-0.02em] lg:text-[40px]'
              style={DISPLAY}>
              {product.name}
            </h1>
            {insp && (
              <p className='mt-1.5 text-[13px] sm:text-[14.5px] text-[#44403c]'>
                {isAr ? "مستوحى من" : "Inspired by"}{" "}
                <ColoredDescription
                  inline
                  text={insp}
                  className='font-semibold text-[#1c1917]'
                />
              </p>
            )}
            {(product.reviewCount ?? 0) > 0 && (
              <button
                type='button'
                className='mt-1.5 block cursor-pointer hover:opacity-80'
                onClick={() => {
                  document.getElementById("product-reviews-section")?.scrollIntoView({ behavior: "smooth" });
                }}>
                <MinimalStarRating rating={product.rating ?? 0} count={product.reviewCount} />
              </button>
            )}
            <p className='mt-2.5 flex items-baseline gap-2.5 tabular-nums'>
              <b className='text-[19px] sm:text-[22px]'>
                {formatMoney(STORE_CURRENCY, displayPrice)}
              </b>
              {hasDiscount && (
                <s className='text-[15px] text-[#6b645f]'>
                  {formatMoney(STORE_CURRENCY, product.price)}
                </s>
              )}
              <small
                className={cn(
                  "text-[13px]",
                  product.available ? "text-[#44403c]" : "font-semibold text-red-600",
                )}>
                {product.available ? t("in_stock") : t("out_of_stock")}
              </small>
            </p>
            {!hasDiscount &&
              product.retailPrice &&
              Number(product.retailPrice) > product.price && (
                <p className='mt-1 text-[13px] text-[#6b645f]'>
                  {t("retail_price") || "Retail price"}:{" "}
                  {formatMoney(STORE_CURRENCY, Number(product.retailPrice))}
                </p>
              )}

            {boxes.length > 0 && (
              <ul
                aria-label={isAr ? "معلومات سريعة" : "Key facts"}
                className='mt-4 grid grid-cols-2 gap-2 p-0'>
                {boxes.map((box) => (
                  <li
                    key={box.key}
                    className='min-w-0 list-none rounded-2xl border border-[#ecebe6] bg-white px-3 py-[11px]'>
                    <small
                      className='block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#78716c]'
                      style={DISPLAY}>
                      {box.label}
                    </small>
                    <b className='mt-[3px] block text-[13px] sm:text-[14.5px] font-semibold leading-[1.3]'>
                      {box.value}
                    </b>
                  </li>
                ))}
              </ul>
            )}

            <div className='mt-[18px] rounded-[22px] border border-[#ecebe6] bg-white p-3.5'>
              {product.variants && product.variants.length > 0 && (
                <div className='mb-3'>
                  <VariantSelector
                    variants={product.variants}
                    selectedVariants={selectedVariants}
                    onVariantChange={(name, value) =>
                      setSelectedVariants((prev) => ({ ...prev, [name]: value }))
                    }
                    strikethroughMap={strikethroughMap}
                  />
                </div>
              )}
              {product.available && (
                <div className='flex items-center justify-between gap-3'>
                  <span className='text-[12.5px] sm:text-[13.5px] font-semibold'>
                    {isAr ? "الكمية" : "Quantity"}
                  </span>
                  <div
                    role='group'
                    className='flex h-11 items-center gap-0.5 overflow-hidden rounded-[14px] border-[1.5px] border-[#dcd9d2] bg-[#f3f2ee] px-[3px]'>
                    <button
                      type='button'
                      onClick={decrementQty}
                      disabled={quantity <= 1}
                      className='h-10 w-10 sm:h-[46px] sm:w-[46px] flex-none rounded-full bg-white text-xl leading-none disabled:opacity-35'
                      aria-label='Decrease quantity'>
                      −
                    </button>
                    <output className='min-w-[34px] text-center text-base font-bold tabular-nums'>
                      {quantity}
                    </output>
                    <button
                      type='button'
                      onClick={incrementQty}
                      disabled={quantity >= maxQty}
                      className='h-10 w-10 sm:h-[46px] sm:w-[46px] flex-none rounded-full bg-white text-xl leading-none disabled:opacity-35'
                      aria-label='Increase quantity'>
                      +
                    </button>
                  </div>
                </div>
              )}
              {product.available && quantity === 1 && nudge && (
                <p className='mt-3 text-[12.5px] sm:text-[13.5px] leading-[1.4] text-[#44403c]'>
                  {nudge}
                </p>
              )}
              <div className='mt-3 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2.5'>
                <Button
                  ref={addToCartBtnRef}
                  type='button'
                  className='flex min-h-12 sm:min-h-[52px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#1c1917] px-2.5 text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[0.05em] text-white shadow-none hover:bg-black'
                  style={DISPLAY}
                  onClick={handleAddToCart}
                  disabled={!product.available || !allVariantsSelected}
                  data-add-to-cart='true'>
                  <ShoppingCart className='h-[17px] w-[17px] flex-none' />
                  {product.available ? t("add_to_cart") : t("out_of_stock")}
                </Button>
                {product.available && (
                  <Button
                    type='button'
                    variant='outline'
                    className='min-h-12 sm:min-h-[52px] w-full whitespace-nowrap rounded-2xl border-[1.5px] border-[#1c1917] bg-white px-2.5 text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[0.05em] text-[#1c1917] shadow-none hover:bg-white'
                    style={DISPLAY}
                    onClick={handleBuyNow}
                    disabled={!allVariantsSelected}
                    data-buy-now='true'>
                    {t("buy_now")}
                  </Button>
                )}
              </div>
            </div>

            {pageContent?.trustNotes && pageContent.trustNotes.length > 0 && (
              <ul
                aria-label={isAr ? "جدير بالمعرفة" : "Good to know"}
                className='mt-3 flex flex-wrap justify-center gap-x-3.5 gap-y-1.5 p-0 text-[12px] sm:text-[12.5px] text-[#44403c]'>
                {pageContent.trustNotes.map((note, idx) => {
                  const text = isAr ? note.textAr || note.text : note.text;
                  const Icon = assureIcon(note.text);
                  return (
                    <li key={idx} className='inline-flex list-none items-center gap-[5px]'>
                      <Icon className='h-4 w-4 text-[#0a7f55]' />
                      {text}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Share */}
            <div className='mt-3 flex items-center justify-center gap-2'>
              <button
                type='button'
                onClick={() => setShowShareMenu(!showShareMenu)}
                className='inline-flex min-h-9 items-center gap-1.5 text-[12.5px] text-[#6b645f] underline underline-offset-[3px]'
                aria-label={t("product.share")}>
                <Share2 className='h-3.5 w-3.5' />
                {t("product.share")}
              </button>
              {showShareMenu && (
                <>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='flex h-8 w-8 items-center justify-center rounded-full border border-[#ecebe6] bg-white'
                    aria-label='Share on Facebook'>
                    <Facebook className='h-3.5 w-3.5' />
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}&text=${encodeURIComponent(product.name)}`}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='flex h-8 w-8 items-center justify-center rounded-full border border-[#ecebe6] bg-white'
                    aria-label='Share on Twitter'>
                    <Twitter className='h-3.5 w-3.5' />
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(product.name + " " + (typeof window !== "undefined" ? window.location.href : ""))}`}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='flex h-8 w-8 items-center justify-center rounded-full border border-[#ecebe6] bg-white'
                    aria-label='Share on WhatsApp'>
                    <svg className='h-3.5 w-3.5' viewBox='0 0 24 24' fill='currentColor'>
                      <path d='M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' />
                    </svg>
                  </a>
                  <button
                    type='button'
                    onClick={() => {
                      if (typeof navigator !== "undefined")
                        navigator.clipboard.writeText(window.location.href);
                    }}
                    className='flex h-8 w-8 items-center justify-center rounded-full border border-[#ecebe6] bg-white'
                    aria-label='Copy link'>
                    <LinkIcon className='h-3.5 w-3.5' />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className='mx-auto max-w-[1180px] px-4 lg:px-6'>
        {/* ── How it smells + the story ── */}
        {(layers.length > 0 || story || tagline) && (
          <div
            dir={isAr ? "rtl" : "ltr"}
            className={cn(
              layers.length > 0 && (story || tagline) && "lg:grid lg:grid-cols-2 lg:gap-10",
            )}>
            {layers.length > 0 && (
              <section className='mt-7' aria-labelledby='pdp-notes'>
                <h2 id='pdp-notes' className={h2} style={DISPLAY}>
                  {isAr ? "كيف تكون رائحته" : "How it smells"}
                </h2>
                <div className='grid gap-2'>
                  {layers.map((layer) => (
                    <div
                      key={layer.key}
                      className={cn("mx-auto w-full rounded-[18px] px-4 py-3.5", layer.bg)}>
                      <small
                        className='block text-center text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#44403c]'
                        style={DISPLAY}>
                        {layer.label}
                      </small>
                      <p className='mt-1 text-center text-[13px] sm:text-[14.5px] font-medium leading-[1.4]'>
                        {noteLine(layer.notes, isAr)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {(story || tagline) && (
              <section className='mt-7' aria-labelledby='pdp-story'>
                <h2 id='pdp-story' className={h2} style={DISPLAY}>
                  {isAr ? "القصة" : "The story"}
                </h2>
                {tagline && (
                  <p className='mb-2 text-sm font-medium'>
                    {isAr ? "هذا العطر: " : "This perfume is: "}
                    {tagline}
                  </p>
                )}
                <div className='max-w-[68ch] text-[13px] sm:text-[14.5px] leading-[1.65] text-[#44403c]'>
                  <ColoredDescription text={story} className='whitespace-pre-line' />
                  {product.longDescription && <ExpandableText text={product.longDescription} />}
                </div>
                {badges.length > 0 && (
                  <div className='flex flex-wrap gap-2 pt-3'>
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className='rounded-full border border-[#ecebe6] bg-white px-2.5 py-1 text-xs font-semibold'>
                        {badge}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* ── Details tabs ── */}
        <section className='mt-7' aria-labelledby='pdp-details'>
          <h2 id='pdp-details' className={h2} style={DISPLAY}>
            {isAr ? "التفاصيل" : "Details"}
          </h2>
          <Tabs defaultValue='shipping'>
            <TabsList className='-mx-4 mb-3 flex h-auto w-auto justify-start gap-1.5 overflow-x-auto rounded-none bg-transparent px-4 py-0 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden'>
              <TabsTrigger value='shipping' className={tabTrigger}>
                {isAr ? "الشحن" : "Shipping"}
              </TabsTrigger>
              <TabsTrigger value='returns' className={tabTrigger}>
                {isAr ? "الإرجاع" : "Returns"}
              </TabsTrigger>
              {ingredients && (
                <TabsTrigger value='ingredients' className={tabTrigger}>
                  {isAr ? "المكونات" : "Ingredients"}
                </TabsTrigger>
              )}
              <TabsTrigger value='layering' className={tabTrigger}>
                {isAr ? "التنسيق" : "Layering"}
              </TabsTrigger>
              {product.specifications && product.specifications.length > 0 && (
                <TabsTrigger value='specs' className={tabTrigger}>
                  {isAr ? "المواصفات" : "Specifications"}
                </TabsTrigger>
              )}
            </TabsList>
            <TabsContent value='shipping' className={tabPanel}>
              <p className='whitespace-pre-line'>
                {isAr
                  ? pageContent?.shippingTextAr || pageContent?.shippingText || "شحن مجاني عند طلب قطعتين أو أكثر."
                  : pageContent?.shippingText || "Free shipping with 2+ items."}
              </p>
            </TabsContent>
            <TabsContent value='returns' className={tabPanel}>
              <p className='whitespace-pre-line'>
                {isAr
                  ? pageContent?.returnsTextAr || pageContent?.returnsText || "استبدال مجاني لجميع الطلبات."
                  : pageContent?.returnsText || "Free exchanges for all orders."}
              </p>
            </TabsContent>
            {ingredients && (
              <TabsContent value='ingredients' className={tabPanel}>
                <p className='whitespace-pre-line'>{ingredients}</p>
              </TabsContent>
            )}
            <TabsContent value='layering' className={tabPanel}>
              {mergedCategoryProducts.length > 0 ? (
                <>
                  <p>
                    {carouselTitle ||
                      (isAr
                        ? "ادمج عطرين لتحصل على عطر ثالث. جرّب مع أحد هذه:"
                        : "Layer two scents to create a third. Try it with one of these:")}
                  </p>
                  <ul className='mt-3.5 grid gap-2.5 p-0'>
                    {mergedCategoryProducts
                      .filter((p) => p.id !== product.id)
                      .map((p) => (
                        <li key={p.id} className='flex list-none items-center gap-3'>
                          <img
                            src={resolveImageUrl(p)}
                            alt=''
                            className='h-[60px] w-[60px] flex-none rounded-xl bg-[#f3f2ee] object-cover'
                            loading='lazy'
                          />
                          <span className='min-w-0 flex-1 leading-[1.3]'>
                            <b className='block truncate text-sm font-semibold text-[#1c1917]'>
                              {p.name}
                            </b>
                            <span className='mt-0.5 block text-[13px] font-semibold tabular-nums text-[#1c1917]'>
                              {formatMoney(STORE_CURRENCY, unitPrice(p))}
                            </span>
                          </span>
                          <button
                            type='button'
                            onClick={() => addLayerProduct(p)}
                            aria-label={`Add ${p.name} to cart`}
                            className='min-h-11 flex-none rounded-xl border-[1.5px] border-[#1c1917] bg-white px-4 text-[13px] font-semibold'>
                            {isAr ? "أضف" : "Add"}
                          </button>
                        </li>
                      ))}
                  </ul>
                </>
              ) : (
                <p>
                  {isAr
                    ? "ابقوا معنا لمعرفة تركيبات التنسيق التي نوصي بها.."
                    : "Stay tuned for our recommended layering combination.."}
                </p>
              )}
            </TabsContent>
            {product.specifications && product.specifications.length > 0 && (
              <TabsContent value='specs' className={tabPanel}>
                {product.specifications.map((spec, idx) => (
                  <div
                    key={idx}
                    className='flex items-baseline justify-between gap-3 border-b border-[#ecebe6] py-1.5 last:border-0'>
                    <span className='text-[13px] sm:text-sm text-[#6b645f]'>{spec.label}</span>
                    <span className='text-[13px] sm:text-sm font-semibold text-[#1c1917]'>{spec.value}</span>
                  </div>
                ))}
              </TabsContent>
            )}
          </Tabs>
        </section>

        {/* ── Questions ── */}
        <section className='mt-7' aria-labelledby='pdp-questions'>
          <h2 id='pdp-questions' className={h2} style={DISPLAY}>
            {isAr ? "أسئلة" : "Questions"}
          </h2>
          <Accordion
            type='single'
            collapsible
            className='rounded-[18px] border border-[#ecebe6] bg-white px-4 py-0.5'>
            {faqs.map((faq, idx) => (
              <AccordionItem
                key={idx}
                value={`faq-${idx}`}
                className='border-b border-[#ecebe6] last:border-b-0'>
                <AccordionTrigger className='py-[15px] text-[13px] sm:text-[14.5px] font-semibold leading-[1.35] hover:no-underline'>
                  {isAr ? faq.questionAr || faq.question : faq.question}
                </AccordionTrigger>
                <AccordionContent>
                  <p className='max-w-[68ch] whitespace-pre-line pb-[15px] text-[13px] sm:text-sm text-[#44403c]'>
                    {isAr ? faq.answerAr || faq.answer : faq.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* ── Reviews ── */}
        <ProductReviewsSection productId={product.id} />
      </div>

      {/* ── Sticky buy bar: appears once the main Add to cart scrolls away ── */}
      {product.available && (
        <div
          aria-hidden={!showStickyCart}
          className={cn(
            "fixed inset-x-0 bottom-[calc(59px+env(safe-area-inset-bottom))] z-[29] flex items-center gap-2.5 border-t border-[#ecebe6] bg-white px-3 py-2 shadow-[0_-8px_24px_-12px_rgba(28,25,23,0.25)] transition-all duration-200 lg:bottom-0 lg:px-[max(24px,calc((100vw-1132px)/2))] lg:py-2.5",
            showStickyCart
              ? "visible translate-y-0 opacity-100"
              : "invisible translate-y-3 opacity-0",
          )}>
          <span className='min-w-0 flex-1 leading-tight'>
            <b className='block truncate text-[12.5px] sm:text-[13.5px]'>
              {product.name}
              {quantity > 1 ? ` × ${quantity}` : ""}
            </b>
            <small className='block truncate text-[12.5px] tabular-nums text-[#44403c]'>
              {formatMoney(STORE_CURRENCY, displayPrice * quantity)}
            </small>
          </span>
          <Button
            type='button'
            tabIndex={showStickyCart ? 0 : -1}
            className='min-h-[46px] flex-none rounded-[14px] bg-[#1c1917] px-4 text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[0.05em] text-white shadow-none hover:bg-black'
            style={DISPLAY}
            onClick={handleAddToCart}
            disabled={!allVariantsSelected}>
            {t("add_to_cart")}
          </Button>
        </div>
      )}

      {/* ── You may also like ── */}
      {bottomCarouselProducts.length > 0 && (
        <BottomProductsCarousel
          products={bottomCarouselProducts}
          title={t("product.you_may_also_like")}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Product Reviews Section — form + list
   ═══════════════════════════════════════════════════════════════════ */

function ProductReviewsSection({ productId }: { productId: string }) {
  const { t, locale } = useMinimalI18n();
  const isAr = locale === "ar";
  const [reviews, setReviews] = useState<
    {
      id: string;
      userName: string;
      rating: number;
      comment: string;
      createdAt: string;
      imageUrl?: string | null;
    }[]
  >([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formRating, setFormRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [formComment, setFormComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formImagePreview, setFormImagePreview] = useState<string | null>(null);
  const [formImageId, setFormImageId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFormImagePreview(URL.createObjectURL(selected));
    setUploadingImage(true);
    try {
      const buffer = new Uint8Array(await selected.arrayBuffer());
      const res = await trpc.product.uploadReviewImage.mutate({
        file: { name: selected.name, type: selected.type, buffer },
      });
      if (res.success && res.result) {
        setFormImageId(res.result.id);
      } else {
        toast.error(
          "error" in res && res.error
            ? res.error
            : isAr
              ? "فشل رفع الصورة"
              : "Failed to upload image",
        );
        setFormImagePreview(null);
      }
    } catch {
      toast.error(isAr ? "فشل رفع الصورة" : "Failed to upload image");
      setFormImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const fetchReviews = useCallback(() => {
    trpc.product.getReviews
      .query({ productId })
      .then((res) => {
        if (res.success && res.result) {
          setReviews(res.result.reviews as any);
          setAvgRating(res.result.averageRating);
          setTotalReviews(res.result.totalReviews);
        }
      })
      .catch(() => {});
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  /* Listen for star-click scroll event from the top of the page */
  useEffect(() => {
    const handler = () => setShowForm(true);
    window.addEventListener("open-review-form", handler);
    return () => window.removeEventListener("open-review-form", handler);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || formRating === 0 || !formComment.trim()) {
      toast.error(isAr ? "يرجى تعبئة جميع الحقول" : "Please fill in all fields");
      return;
    }
    setSubmitting(true);
    try {
      const res = await trpc.product.createReview.mutate({
        productId,
        userName: formName.trim(),
        rating: formRating,
        comment: formComment.trim(),
        imageId: formImageId ?? undefined,
      });
      if (res.success) {
        toast.success(
          isAr
            ? "شكراً لتقييمك! سيظهر بعد مراجعته"
            : "Thank you for your review! It'll appear once reviewed.",
        );
        setFormName("");
        setFormRating(0);
        setFormComment("");
        setFormImagePreview(null);
        setFormImageId(null);
        setShowForm(false);
        fetchReviews();
      }
    } catch {
      toast.error(isAr ? "حدث خطأ" : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id='product-reviews-section' className='mt-7'>
      {/* Header */}
      <div className='mb-3'>
        <div>
          <h2
            className='text-[17px] sm:text-[19px] font-bold leading-[1.2] tracking-[-0.02em]'
            style={{ fontFamily: "var(--font-heading, 'Poppins', sans-serif)" }}>
            {isAr ? "ماذا يقول عملاء SYNT" : "What SYNT customers say"}
          </h2>
          {totalReviews > 0 && (
            <div className='mt-1 flex items-center gap-2'>
              <MinimalStarRating rating={avgRating} />
              <span className='text-[13px] text-[#6b645f]'>
                {avgRating.toFixed(1)} ({totalReviews})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className='mb-6 max-w-lg space-y-4 rounded-[18px] border border-[#ecebe6] bg-white p-4'>
          <div>
            <label className='block text-sm text-gray-700 mb-1'>
              {isAr ? "الاسم" : "Your Name"}
            </label>
            <input
              type='text'
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              maxLength={50}
              className='w-full rounded-xl border border-[#e2e0da] bg-[#faf9f7] px-3 py-2 text-base outline-none transition-colors focus:border-gray-900'
              placeholder={isAr ? "أدخل اسمك" : "Enter your name"}
            />
          </div>
          <div>
            <label className='block text-sm text-gray-700 mb-1'>
              {isAr ? "التقييم" : "Rating"}
            </label>
            <div className='flex gap-1'>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type='button'
                  onClick={() => setFormRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className='p-0.5 transition-transform hover:scale-110'>
                  <Star
                    className={`w-6 h-6 ${
                      star <= (hoverRating || formRating)
                        ? "fill-gray-900 text-gray-900"
                        : "text-gray-300"
                    } transition-colors`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className='block text-sm text-gray-700 mb-1'>
              {isAr ? "التعليق" : "Comment"}
            </label>
            <textarea
              value={formComment}
              onChange={(e) => setFormComment(e.target.value)}
              maxLength={500}
              rows={3}
              className='w-full resize-none rounded-xl border border-[#e2e0da] bg-[#faf9f7] px-3 py-2 text-base outline-none transition-colors focus:border-gray-900'
              placeholder={isAr ? "شاركنا رأيك..." : "Share your thoughts..."}
            />
          </div>
          <div>
            <label className='block text-sm text-gray-700 mb-1'>
              {isAr ? "صورة (اختياري)" : "Photo (optional)"}
            </label>
            {formImagePreview ? (
              <div className='relative w-20 h-20'>
                <img
                  src={formImagePreview}
                  alt=''
                  className='w-20 h-20 object-cover border border-gray-200'
                />
                {uploadingImage && (
                  <div className='absolute inset-0 bg-white/70 flex items-center justify-center'>
                    <span className='text-[10px] text-gray-600'>
                      {isAr ? "جاري الرفع..." : "Uploading..."}
                    </span>
                  </div>
                )}
                <button
                  type='button'
                  onClick={() => {
                    setFormImagePreview(null);
                    setFormImageId(null);
                  }}
                  className='absolute -top-2 -end-2 w-5 h-5 bg-gray-900 text-white rounded-full flex items-center justify-center'
                  aria-label='Remove image'>
                  <X className='w-3 h-3' />
                </button>
              </div>
            ) : (
              <input
                type='file'
                accept='image/jpeg,image/png,image/webp'
                onChange={handleImageSelect}
                className='text-xs text-gray-600'
              />
            )}
          </div>
          <Button
            type='submit'
            disabled={submitting || uploadingImage}
            className='rounded-2xl bg-[#1c1917] px-8 py-2 text-white hover:bg-black'>
            {submitting
              ? (isAr ? "جاري الإرسال..." : "Submitting...")
              : (isAr ? "إرسال التقييم" : "Submit Review")}
          </Button>
        </form>
      )}

      {/* Review list: one slow loop (printed twice, the track slides by half its width) */}
      {reviews.length === 0 ? (
        <p className='text-sm text-[#6b645f]'>
          {isAr ? "لا توجد تقييمات بعد. كن أول من يقيّم!" : "No reviews yet. Be the first to review!"}
        </p>
      ) : (
        <div
          className={cn(
            "-mx-4 overflow-hidden pb-1.5 pt-0.5 lg:mx-0",
            reviews.length >= 3 &&
              "[mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] [-webkit-mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]",
          )}>
          <div
            className={cn(
              "flex w-max",
              reviews.length >= 3
                ? "animate-[pb-mq_48s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:animate-none"
                : "px-4 lg:px-0",
            )}>
            {(reviews.length >= 3 ? [...reviews, ...reviews] : reviews).map((review, i) => (
              <figure
                key={`${review.id}-${i}`}
                aria-hidden={i >= reviews.length ? true : undefined}
                className='me-3 flex w-[270px] flex-none flex-col gap-3 rounded-[18px] border border-[#ecebe6] bg-white p-4 lg:me-4 lg:w-80'>
                <MinimalStarRating rating={review.rating} />
                <p className='text-[13px] sm:text-[14.5px] leading-[1.6]'>{review.comment}</p>
                {review.imageUrl && (
                  <img
                    src={review.imageUrl}
                    alt=''
                    className='h-20 w-20 rounded-xl object-cover'
                  />
                )}
                <figcaption className='mt-auto flex items-center gap-2 text-[13px] font-semibold text-[#44403c]'>
                  <i className='flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#e7f6ee] text-xs font-bold not-italic text-[#075c3e]'>
                    {review.userName.trim().charAt(0).toUpperCase()}
                  </i>
                  {review.userName}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
      <div className='mt-3 flex justify-center'>
        <Button
          variant='outline'
          size='sm'
          className='min-h-11 rounded-full border-[1.5px] border-[#1c1917] bg-white px-4 text-[13px] font-semibold text-[#1c1917] shadow-none hover:bg-[#1c1917] hover:text-white'
          onClick={() => setShowForm(!showForm)}>
          {showForm
            ? (isAr ? "إلغاء" : "Cancel")
            : (isAr ? "أضف تقييم" : "Write a Review")}
        </Button>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Inline Category Carousel (matchperfumes style)
   Compact cards inside the info column
   ═══════════════════════════════════════════════════════════════════ */

function InlineCategoryCarousel({
  title,
  products,
  currentProductId,
  selectedIds,
  onToggle,
}: {
  title: string;
  products: FeaturedProduct[];
  currentProductId: string;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, products]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "right" ? 200 : -200,
      behavior: "smooth",
    });
  };

  const filteredProducts = products.filter((p) => p.id !== currentProductId);
  if (filteredProducts.length === 0) return null;

  return (
    <div>
      <p className='text-sm font-semibold text-gray-800 mb-3'>{title}</p>
      <div className='relative group/carousel'>
        <button
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          className='absolute -start-2 top-1/2 -translate-y-1/2 z-10 hidden md:flex w-7 h-7 items-center justify-center bg-white border border-stone-200 shadow-sm hover:border-stone-900 disabled:opacity-0 transition-all'
          aria-label='Scroll left'>
          <ChevronLeft className='w-3.5 h-3.5' />
        </button>
        <button
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          className='absolute -end-2 top-1/2 -translate-y-1/2 z-10 hidden md:flex w-7 h-7 items-center justify-center bg-white border border-stone-200 shadow-sm hover:border-stone-900 disabled:opacity-0 transition-all'
          aria-label='Scroll right'>
          <ChevronRight className='w-3.5 h-3.5' />
        </button>

        <div
          ref={scrollRef}
          className='flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1'>
          {filteredProducts.map((p) => (
            <InlineProductCard
              key={p.id}
              product={p}
              isSelected={selectedIds.has(p.id)}
              onToggle={() => onToggle(p.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Small inline card for category carousels ── */

function InlineProductCard({
  product,
  isSelected,
  onToggle,
}: {
  product: FeaturedProduct;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const imageUrl = resolveImageUrl(product);
  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice !== null &&
    Number(product.discountPrice) < product.price;
  const displayPrice = hasDiscount
    ? Number(product.discountPrice)
    : product.price;
  const productUrl = getProductUrl(product);

  return (
    <div
      role='button'
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); } }}
      className={`flex-none w-[130px] snap-start border transition-colors bg-white p-2 cursor-pointer ${isSelected ? "border-emerald-500 ring-1 ring-emerald-500" : "border-gray-100 hover:border-gray-300"}`}>
      {/* Checkbox */}
      <div
        className={`w-5 h-5 mb-1.5 flex items-center justify-center border-2 transition-all ${isSelected ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300 bg-white"}`}
        aria-hidden='true'>
        {isSelected && <Check className='w-3 h-3' />}
      </div>
      <div className='group/card'>
        <div className='aspect-square bg-stone-50 overflow-hidden mb-2'>
          <img
            src={imageUrl}
            alt={product.name}
            className='w-full h-full object-cover transition-transform duration-300 group-hover/card:scale-105'
            loading='lazy'
          />
        </div>
        <h4 className='text-xs font-medium text-gray-800 line-clamp-1'>
          {product.name}
        </h4>
        <div className='flex items-center gap-1.5 mt-0.5'>
          {hasDiscount && (
            <span className='text-[10px] text-gray-400 line-through'>
              {product.price} {STORE_CURRENCY}
            </span>
          )}
          <span
            className={`text-xs font-semibold ${hasDiscount ? "text-red-600" : "text-gray-800"}`}>
            {displayPrice} {STORE_CURRENCY}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Bottom Full-Width "Products you may like" Carousel
   Large cards with hover overlays
   ═══════════════════════════════════════════════════════════════════ */

function BottomProductsCarousel({
  products,
  title,
}: {
  products: FeaturedProduct[];
  title: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const { t } = useMinimalI18n();
  const { addItem } = useCart();
  const { trackEvent } = useTracking();

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, products]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.querySelector("[data-bottom-card]");
    const cardWidth = card?.clientWidth ?? 280;
    const gap = 24;
    el.scrollBy({
      left:
        direction === "right" ? (cardWidth + gap) * 2 : -(cardWidth + gap) * 2,
      behavior: "smooth",
    });
  };

  if (products.length === 0) return null;

  return (
    <div className='bg-stone-50/50 py-16'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='text-center mb-8'>
          <h2 className='text-2xl font-medium text-stone-900'>{title}</h2>
          <div className='h-[2px] w-24 bg-stone-900 mt-2 mx-auto' />
        </div>

        <div className='relative'>
          <button
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            className='absolute -left-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex w-10 h-10 items-center justify-center bg-white border border-stone-200 shadow-sm text-stone-600 hover:text-stone-900 hover:border-stone-900 disabled:opacity-0 transition-all rounded-full'
            aria-label='Previous'>
            <ChevronLeft className='w-5 h-5' />
          </button>
          <button
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            className='absolute -right-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex w-10 h-10 items-center justify-center bg-white border border-stone-200 shadow-sm text-stone-600 hover:text-stone-900 hover:border-stone-900 disabled:opacity-0 transition-all rounded-full'
            aria-label='Next'>
            <ChevronRight className='w-5 h-5' />
          </button>

          <div
            ref={scrollRef}
            className='flex gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 justify-center'>
            {products.map((product) => (
              <BottomProductCard
                key={product.id}
                product={product}
                onAddToCart={() => {
                  if (!product.available) return;
                  const price = product.discountPrice
                    ? Number(product.discountPrice)
                    : product.price;
                  const success = addItem(
                    {
                      id: product.id,
                      name: product.name,
                      price,
                      imageUrl: resolveImageUrl(product),
                      stock: product.stock,
                      categoryName: product.categoryName ?? undefined,
                      available: product.available,
                    },
                    1,
                    {},
                  );
                  if (success) {
                    trackAddToCartEvent(trackEvent, {
                      id: product.id,
                      name: product.name,
                      price,
                      categoryName: product.categoryName,
                    });
                  }
                  showCartToast({
                    name: product.name,
                    price,
                    imageUrl: resolveImageUrl(product),
                  });
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Large card for bottom carousel ── */

function BottomProductCard({
  product,
  onAddToCart,
}: {
  product: FeaturedProduct;
  onAddToCart: () => void;
}) {
  const { t } = useMinimalI18n();
  const { toggle, isWishlisted } = useWishlist();
  const imageUrl = resolveImageUrl(product);
  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice !== null &&
    Number(product.discountPrice) < product.price;
  const displayPrice = hasDiscount
    ? Number(product.discountPrice)
    : product.price;
  // Retail price is intentionally not shown on this related-products card —
  // only on the dedicated product detail page (client request).
  const productUrl = getProductUrl(product);
  const wishlisted = isWishlisted(product.id);

  return (
    <div
      data-bottom-card
      className='flex-none w-[240px] sm:w-[260px] snap-start group/bcard'>
      <div className='relative aspect-square bg-stone-100 overflow-hidden'>
        <Link href={productUrl}>
          <img
            src={imageUrl}
            alt={product.name}
            className='w-full h-full object-cover transition-transform duration-500 group-hover/bcard:scale-105'
            loading='lazy'
          />
        </Link>
        <div className='absolute bottom-3 start-3 flex gap-2 opacity-0 group-hover/bcard:opacity-100 transition-opacity duration-300'>
          <button
            type='button'
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggle(product.id);
            }}
            className={cn(
              "w-9 h-9 flex items-center justify-center rounded-full shadow-md transition-colors",
              wishlisted
                ? "bg-red-50 text-red-500 hover:bg-red-100"
                : "bg-white text-stone-700 hover:bg-stone-100",
            )}
            aria-label={
              wishlisted ? t("removed_from_wishlist") : t("added_to_wishlist")
            }>
            <Heart className={cn("w-4 h-4", wishlisted && "fill-current")} />
          </button>
          <Link
            href={productUrl}
            className='w-9 h-9 flex items-center justify-center bg-white rounded-full shadow-md hover:bg-stone-900 hover:text-white transition-colors'
            aria-label='View'>
            <Eye className='w-4 h-4' />
          </Link>
        </div>
        {product.badgeText && !hasDiscount && (
          <span
            className='absolute top-3 start-3 bg-stone-900 text-white text-[10px] font-semibold px-2 py-0.5 animate-badge-pop'
            style={{
              backgroundColor: product.badgeColor || undefined,
              color: product.badgeTextColor || undefined,
            }}>
            {product.badgeText}
          </span>
        )}
        {product.available && !hasDiscount && !product.badgeText && (
          <span className='absolute top-3 start-3 bg-stone-900 text-white text-[10px] font-semibold px-2 py-0.5'>
            {t("new") || "New"}
          </span>
        )}
        {hasDiscount && (
          <span className='absolute top-3 start-3 bg-red-600 text-white text-[10px] font-semibold px-2 py-0.5'>
            {t("sale") || "Sale"}
          </span>
        )}
      </div>

      <div className='pt-3 text-center'>
        <Link href={productUrl}>
          <h3 className='text-sm font-medium text-stone-800 line-clamp-1 hover:text-stone-600 transition-colors'>
            {product.name}
          </h3>
        </Link>
        <div className='flex items-center justify-center gap-2 mt-1'>
          {hasDiscount && (
            <span className='text-xs text-stone-400 line-through'>
              {product.price} {STORE_CURRENCY}
            </span>
          )}
          <span
            className={`text-sm font-semibold ${hasDiscount ? "text-red-600" : "text-stone-800"}`}>
            {displayPrice} {STORE_CURRENCY}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            onAddToCart();
          }}
          disabled={!product.available}
          data-add-to-cart='true'
          className='mt-3 w-full py-2.5 border border-stone-900 text-stone-900 text-xs font-medium uppercase tracking-wider hover:bg-stone-900 hover:text-white transition-colors disabled:border-stone-300 disabled:text-stone-400 disabled:cursor-not-allowed disabled:hover:bg-transparent'>
          {product.available ? t("add_to_cart") : t("out_of_stock")}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Expandable Text (Read more / Read less)
   ═══════════════════════════════════════════════════════════════════ */

function ExpandableText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useMinimalI18n();

  return (
    <div className='mt-2'>
      <div
        className={`text-sm text-gray-600 leading-relaxed whitespace-pre-line ${!expanded ? "line-clamp-3" : ""}`}>
        {text}
      </div>
      <button
        onClick={() => setExpanded(!expanded)}
        className='text-sm text-gray-900 underline underline-offset-2 mt-1 hover:text-gray-700 transition-colors'>
        {expanded
          ? t("read_less") || "Read less"
          : t("read_more") || "Read more"}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Utility: Resolve image URL from a product
   ═══════════════════════════════════════════════════════════════════ */

/**
 * Renders a fragrance note list as plain sentence-case text.
 * Notes are typically entered in ALL CAPS in the dashboard, which reads as
 * shouting next to the rest of the accordion — this normalises them so they
 * match the Ingredients line. Left untouched for non-Latin text (e.g. Arabic),
 * where casing doesn't apply.
 */
/** "Pear, Lavender, Mint" -> "Pear, lavender, mint": one sentence per layer, first letter capital. */
function noteLine(notes: string[], isAr: boolean): string {
  const line = notes.join(isAr ? "، " : ", ");
  return /[A-Za-z]/.test(line) ? line.charAt(0) + line.slice(1).toLowerCase() : line;
}

function toSimpleText(value: string | undefined): string | undefined {
  if (!value) return value;
  const trimmed = value.trim();
  if (!/[A-Za-z]/.test(trimmed)) return trimmed;
  const lowered = trimmed.toLowerCase();
  return lowered.charAt(0).toUpperCase() + lowered.slice(1);
}

function resolveImageUrl(product: FeaturedProduct): string {
  if (product.images && product.images.length > 0) {
    const primary = product.images.find((img) => img.isPrimary);
    const url = (primary || product.images[0])?.url;
    if (!url) return "/assets/placeholder-product.png";
    if (url.startsWith("http") || url.startsWith("/")) return url;
    return `/uploads/${url}`;
  }
  if (!product.imageUrl) return "/assets/placeholder-product.png";
  if (product.imageUrl.startsWith("http") || product.imageUrl.startsWith("/"))
    return product.imageUrl;
  return `/uploads/${product.imageUrl}`;
}

ProductPageMinimal.displayName = "ProductPageMinimal";

/* ═══════════════════════════════════════════════════════════════════
   Colored Description Parser
   Syntax: [color:#hex]colored text[/color]
   ═══════════════════════════════════════════════════════════════════ */

const COLOR_REGEX = /\[color:(#[0-9a-fA-F]{3,8})\]([\s\S]*?)\[\/color\]/g;

function ColoredDescription({
  text,
  className,
  inline = false,
}: {
  text: string;
  className?: string;
  inline?: boolean;
}) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;
  const regex = new RegExp(COLOR_REGEX.source, "g");

  while ((match = regex.exec(text)) !== null) {
    // Plain text before this match
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    // Colored span — only allow valid hex colors
    const color = match[1]!;
    const content = match[2]!;
    parts.push(
      <span key={keyIdx++} style={{ color }}>
        {content}
      </span>,
    );
    lastIndex = match.index + match[0].length;
  }
  // Remaining plain text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return inline ? (
    <span className={className}>{parts}</span>
  ) : (
    <p className={className}>{parts}</p>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Star Rating Component (Minimal template)
   ═══════════════════════════════════════════════════════════════════ */

function MinimalStarRating({
  rating,
  count,
}: {
  rating: number;
  count?: number;
}) {
  const stars: React.ReactNode[] = [];
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.25;

  for (let i = 0; i < full; i++)
    stars.push(
      <Star
        key={`f${i}`}
        className='h-4 w-4 fill-gray-900 text-gray-900'
      />,
    );
  if (half)
    stars.push(
      <StarHalf key='h' className='h-4 w-4 fill-gray-900 text-gray-900' />,
    );
  for (let i = 0; i < 5 - Math.ceil(rating); i++)
    stars.push(<Star key={`e${i}`} className='h-4 w-4 text-gray-300' />);

  return (
    <div className='flex items-center gap-2'>
      <div className='flex gap-0.5'>{stars}</div>
      {count !== undefined && (
        <span className='text-xs text-gray-400'>
          {rating.toFixed(1)} ({count})
        </span>
      )}
    </div>
  );
}
