export interface FragranceInfoLike {
  longevity?: string;
  longevityAr?: string;
  scentIntensity?: string;
  scentIntensityAr?: string;
  concentration?: string;
  whenToUse?: string;
  whenToUseAr?: string;
}

export interface InfoBox {
  key: "lasts" | "intensity" | "concentration" | "wear";
  label: string;
  value: string;
}

const LABELS = {
  lasts: { en: "Lasts", ar: "الثبات" },
  intensity: { en: "Intensity", ar: "الشدة" },
  concentration: { en: "Concentration", ar: "التركيز" },
  wear: { en: "Wear it", ar: "يناسب" },
} as const;

/**
 * The four quick-facts boxes under the price (Lasts / Intensity /
 * Concentration / Wear it). A box with no value is left out entirely, so a
 * product with only some fields filled in shows only those.
 */
export function buildInfoBoxes(
  info: FragranceInfoLike | null | undefined,
  isAr: boolean,
): InfoBox[] {
  if (!info) return [];
  const pick = (en?: string, ar?: string) =>
    ((isAr && ar?.trim() ? ar : en) ?? "").trim();
  const entries: [InfoBox["key"], string][] = [
    ["lasts", pick(info.longevity, info.longevityAr)],
    ["intensity", pick(info.scentIntensity, info.scentIntensityAr)],
    ["concentration", (info.concentration ?? "").trim()],
    ["wear", pick(info.whenToUse, info.whenToUseAr)],
  ];
  return entries
    .filter(([, value]) => value.length > 0)
    .map(([key, value]) => ({
      key,
      label: isAr ? LABELS[key].ar : LABELS[key].en,
      value,
    }));
}

/** Splits a comma/newline separated notes string into trimmed chips. */
export function splitNotes(value: string | null | undefined): string[] {
  return (value ?? "")
    .split(/[,،\n]/)
    .map((note) => note.trim())
    .filter(Boolean);
}
