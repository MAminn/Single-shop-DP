/** Helpers for the Niche Perfumes section (inspired-by line, brand chips, notes). */

const COLOR_TAGS = /\[color:#[0-9a-fA-F]{3,8}\]|\[\/color\]/g;

/** "[color:#c00]Imperial Valley[/color] by Gissah" -> "Imperial Valley by Gissah" */
export function stripColorTags(text: string): string {
  return text.replace(COLOR_TAGS, "").replace(/\s+/g, " ").trim();
}

/** The house/brand: whatever follows the last " by " ("Imperial Valley by Gissah" -> "Gissah"). */
export function inspirationBrand(inspiredBy?: string | null): string | null {
  if (!inspiredBy) return null;
  const clean = stripColorTags(inspiredBy);
  const idx = clean.toLowerCase().lastIndexOf(" by ");
  if (idx < 0) return null;
  const brand = clean.slice(idx + 4).trim();
  return brand || null;
}

/** Unique brands in first-seen order, case-insensitively de-duplicated. */
export function nicheBrands(
  products: ReadonlyArray<{ inspiredBy?: string | null }>,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of products) {
    const b = inspirationBrand(p.inspiredBy);
    if (b && !seen.has(b.toLowerCase())) {
      seen.add(b.toLowerCase());
      out.push(b);
    }
  }
  return out;
}

/** "Davana, Italian bergamot, Pink pepper" -> "Davana · Italian bergamot · Pink pepper" (first 3). */
export function formatNotesLine(
  info?: { topNotes?: string | null; middleNotes?: string | null; baseNotes?: string | null } | null,
): string | null {
  const raw = info?.topNotes || info?.middleNotes || info?.baseNotes;
  if (!raw) return null;
  const parts = raw
    .split(/[,،·\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  return parts.length ? parts.join(" · ") : null;
}

/** Splits "Rare houses. Same EGP 650." into ["Rare houses.", "Same EGP 650."] (second line is accented). */
export function splitHeadline(title: string): [string, string | null] {
  const m = title.match(/^(.+?[.!؟?])\s+(.+)$/);
  return m ? [m[1]!, m[2]!] : [title, null];
}
