import type {
  CustomFontFileRow,
  TypographyRoleKey,
  TypographySettings,
} from "#root/shared/database/drizzle/schema";

/**
 * The site's built-in fonts, unchanged from before this feature existed —
 * every role falls back to these when unassigned, so a store that never
 * touches Typography settings renders identically to today.
 */
const ROLE_FALLBACK_STACK: Record<TypographyRoleKey, string> = {
  heading: `"LaRojaTV", "Poppins", sans-serif`,
  body: `"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,
  buttons: `"LaRojaTV", "Poppins", sans-serif`,
  nav: `"LaRojaTV", "Poppins", sans-serif`,
  productTitle: `"LaRojaTV", "Poppins", sans-serif`,
  price: `"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,
  formInput: `"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,
};

const ROLE_CSS_VAR: Record<TypographyRoleKey, string> = {
  heading: "--font-heading",
  body: "--font-body",
  buttons: "--font-buttons",
  nav: "--font-nav",
  productTitle: "--font-product-title",
  price: "--font-price",
  formInput: "--font-form-input",
};

function escapeCssString(value: string): string {
  return value.replace(/["\\]/g, "\\$&");
}

// CustomFontFileRow.format stores the short extension token ("ttf") used for
// matching/display, but @font-face src's format() requires the real CSS
// keyword — "ttf" is not a valid format() value and browsers silently skip
// the source when it's wrong, so the font never loads.
const CSS_FORMAT_KEYWORD: Record<CustomFontFileRow["format"], string> = {
  woff2: "woff2",
  woff: "woff",
  ttf: "truetype",
};

const FONT_MIME: Record<CustomFontFileRow["format"], string> = {
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
};

/**
 * The font files worth preloading: the ones behind headings and body text.
 * Everything else still loads when the page uses it (font-display: swap).
 */
export function criticalFontPreloads(
  settings: TypographySettings | undefined,
  fonts: CustomFontFileRow[] | undefined,
): { href: string; type: string }[] {
  const out = new Map<string, { href: string; type: string }>();
  for (const role of ["heading", "body"] as const) {
    const assignment = settings?.roles?.[role];
    if (!assignment) continue;
    // The last matching @font-face rule is the one the browser uses.
    const match = (fonts ?? [])
      .filter(
        (f) =>
          f.familyName === assignment.familyName &&
          f.weight === assignment.weight &&
          f.style === "normal",
      )
      .at(-1);
    if (match) {
      out.set(match.fileUrl, { href: match.fileUrl, type: FONT_MIME[match.format] });
    }
  }
  return [...out.values()];
}

/**
 * Builds the `<style>` contents for admin-assigned typography: real
 * @font-face rules for every uploaded weight/style actually referenced by a
 * role, plus a :root block of CSS custom properties every template reads
 * from (layouts/style.css, components/ui/button.tsx, etc). Unassigned roles
 * resolve to the site's existing hardcoded fonts, so this is purely additive
 * — safe to call even when nothing has been configured yet.
 */
export function buildTypographyHeadCss(
  settings: TypographySettings | undefined,
  fonts: CustomFontFileRow[] | undefined,
): string {
  const roles = settings?.roles;
  const fontFiles = fonts ?? [];

  const assignedPairs = new Set<string>();
  if (roles) {
    for (const assignment of Object.values(roles)) {
      if (assignment) {
        assignedPairs.add(`${assignment.familyName}::${assignment.weight}`);
      }
    }
  }

  const relevantFiles = fontFiles.filter((f) =>
    assignedPairs.has(`${f.familyName}::${f.weight}`),
  );

  const fontFaceRules = relevantFiles
    .map(
      (f) => `@font-face {
  font-family: "${escapeCssString(f.familyName)}";
  src: url("${f.fileUrl}") format("${CSS_FORMAT_KEYWORD[f.format]}");
  font-weight: ${f.weight};
  font-style: ${f.style};
  font-display: swap;
}`,
    )
    .join("\n");

  const varLines = (Object.keys(ROLE_CSS_VAR) as TypographyRoleKey[]).map((role) => {
    const assignment = roles?.[role];
    const fallback = ROLE_FALLBACK_STACK[role];
    const value = assignment
      ? `"${escapeCssString(assignment.familyName)}", ${fallback}`
      : fallback;
    return `  ${ROLE_CSS_VAR[role]}: ${value};`;
  });

  return `${fontFaceRules}\n:root {\n${varLines.join("\n")}\n}`;
}
