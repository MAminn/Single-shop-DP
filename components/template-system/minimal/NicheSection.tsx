import { useRef, useState } from "react";
import { Plus, Check } from "lucide-react";
import { Link } from "#root/components/utils/Link";
import { useCart } from "#root/lib/context/CartContext";
import { useTracking } from "#root/frontend/contexts/TrackingContext";
import { trackAddToCartEvent } from "#root/frontend/tracking/add-to-cart-event";
import { getProductUrl } from "#root/lib/utils/route-helpers";
import { showCartToast, flyToCart } from "#root/components/ui/cart-toast";
import { STORE_CURRENCY } from "#root/shared/config/branding";
import { formatMoney } from "#root/components/template-system/cartPage/CartExtras";
import type { MinimalProduct } from "./MinimalProductCard";
import {
  nicheBrands,
  splitHeadline,
  stripColorTags,
} from "./nicheHelpers";

const MINT = "#6ee7c5";
const DISPLAY = "var(--font-heading, 'Poppins', sans-serif)";

function imageOf(p: MinimalProduct): string {
  const primary = p.images?.find((i) => i.isPrimary) ?? p.images?.[0];
  const url = primary?.url ?? p.imageUrl;
  if (!url) return "/assets/placeholder-product.png";
  return url.startsWith("http") || url.startsWith("/") ? url : `/uploads/${url}`;
}

function NicheCard({ product }: { product: MinimalProduct }) {
  const { addItem } = useCart();
  const { trackEvent } = useTracking();
  const btnRef = useRef<HTMLButtonElement>(null);
  const [added, setAdded] = useState(false);
  const img = imageOf(product);

  const hasDiscount =
    product.discountPrice != null &&
    product.discountPrice !== "" &&
    Number(product.discountPrice) < product.price;
  const price = hasDiscount ? Number(product.discountPrice) : product.price;
  const url = getProductUrl(product);

  const add = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.available) return;
    flyToCart(btnRef.current, img);
    const ok = addItem(
      {
        id: product.id,
        name: product.name,
        price,
        imageUrl: img,
        stock: product.stock,
        categoryName: product.categoryName ?? undefined,
        originalPrice: hasDiscount ? product.price : undefined,
      },
      1,
      {},
    );
    if (ok) {
      trackAddToCartEvent(trackEvent, {
        id: product.id,
        name: product.name,
        price,
        categoryName: product.categoryName,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
    }
    showCartToast({ name: product.name, price, imageUrl: img });
  };

  return (
    <article
      data-card
      className="flex w-[46%] max-w-[240px] flex-none snap-start flex-col overflow-hidden rounded-[18px] border border-[#ecebe6] bg-white text-[#1c1917] shadow-[0_1px_2px_rgba(28,25,23,0.04)] md:w-60">
      <Link href={url} className="relative block aspect-square bg-[#f3f2ee]">
        <img
          src={img}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        {product.badgeText && (
          <span
            className="absolute left-2 top-2 rounded-full bg-white px-[9px] py-[3px] text-[11.5px] font-semibold leading-[1.4] text-[#1c1917] shadow-[0_1px_3px_rgba(0,0,0,0.14)]"
            style={{
              backgroundColor: product.badgeColor || undefined,
              color: product.badgeTextColor || undefined,
            }}>
            {product.badgeText}
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px] px-3 pb-3 pt-2.5">
        <h3 className="text-[15px] font-semibold leading-tight">
          <Link href={url} className="block hover:underline underline-offset-[3px]">
            {product.name}
          </Link>
        </h3>
        {product.inspiredBy && (
          <p className="min-h-[2.7em] text-[12.5px] leading-[1.35] text-[#6b645f]">
            Inspired by{" "}
            <b className="font-semibold text-[#44403c]">
              {stripColorTags(product.inspiredBy)}
            </b>
          </p>
        )}
        {product.notesLine && (
          <p className="text-[12.5px] leading-[1.35] text-[#44403c]">
            {product.notesLine}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-[9px]">
          <div className="flex min-w-0 flex-col leading-[1.15] tabular-nums">
            <b className="whitespace-nowrap text-[15px]">
              {formatMoney(STORE_CURRENCY, price)}
            </b>
            {hasDiscount && (
              <s className="whitespace-nowrap text-[12px] text-[#6b645f]">
                {formatMoney(STORE_CURRENCY, product.price)}
              </s>
            )}
          </div>
          <button
            ref={btnRef}
            type="button"
            onClick={add}
            disabled={!product.available}
            aria-label={`Add ${product.name}`}
            data-add-to-cart="true"
            className="inline-flex h-11 min-w-11 flex-none items-center justify-center rounded-full text-white transition-transform active:scale-95 disabled:opacity-40"
            style={{ background: added ? MINT : "#1c1917", color: added ? "#062d22" : undefined }}>
            {added ? <Check className="h-[17px] w-[17px]" /> : <Plus className="h-[17px] w-[17px]" />}
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Niche Perfumes: dark section with eyebrow, two-line headline (second line
 * accented), intro, brand chips and a snap rail of product cards.
 */
export function NicheSection({
  products,
  title,
  subtitle,
  eyebrow = "Niche Perfumes",
}: {
  products: MinimalProduct[];
  title?: string;
  subtitle?: string;
  eyebrow?: string;
}) {
  if (products.length === 0) return null;
  const brands = nicheBrands(products);
  const [line1, line2] = splitHeadline(title ?? "");

  return (
    <section
      className="text-white"
      style={{
        background:
          "radial-gradient(130% 150% at 100% 0%, #2c3b35 0%, #1c1917 58%)",
      }}>
      <div className="mx-auto max-w-[1180px] px-4 pb-5 pt-[30px]">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: MINT, fontFamily: DISPLAY }}>
          {eyebrow}
        </p>
        {title && (
          <h2
            className="mt-2.5 text-[30px] font-extrabold leading-[0.9] tracking-[-0.02em] sm:text-[34px] sm:leading-[1.05]"
            style={{ fontFamily: DISPLAY }}>
            {line1}
            {line2 && (
              <>
                <br />
                <span style={{ color: MINT }}>{line2}</span>
              </>
            )}
          </h2>
        )}
        {subtitle && (
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-[1.35] text-white/80 sm:text-[15px]">
            {subtitle}
          </p>
        )}
        {brands.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-1.5">
            {brands.map((b) => (
              <li
                key={b}
                className="rounded-full border border-white/40 px-3 py-1 text-[12px] font-semibold leading-[1.2]">
                {b}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mx-auto max-w-[1180px]">
        <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-2.5 pt-0.5 [scroll-padding-inline:16px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {products.map((p) => (
            <NicheCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
