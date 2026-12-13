import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const DASHBOARD = join(__dirname, "..", "..", "pages", "dashboard");

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return pageFiles(full);
    return name === "+Page.tsx" ? [full] : [];
  });
}

// Anything that deletes data straight from a dashboard page.
const DELETE_CALL = /\.(delete|remove|destroy)[A-Za-z]*\.mutate\(/;
// Evidence the page asks first.
const ASKS_FIRST = /ConfirmDeleteDialog|AlertDialog|window\.confirm\(|[^.\w]confirm\(|<Dialog\b/;

describe("dashboard deletes ask before deleting", () => {
  const files = pageFiles(DASHBOARD);

  it("finds the dashboard pages", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    if (!DELETE_CALL.test(source)) continue;

    it(`${file.slice(DASHBOARD.length + 1)} confirms before deleting`, () => {
      expect(source).toMatch(ASKS_FIRST);
    });
  }

  // Delete buttons that used to fire the request on the first click.
  const used = [
    "products/+Page.tsx",
    "admin/pixels/custom-events/+Page.tsx",
    "admin/typography/+Page.tsx",
    "settings/+Page.tsx",
  ];
  for (const rel of used) {
    it(`${rel} uses the shared confirm dialog`, () => {
      const source = readFileSync(join(DASHBOARD, rel), "utf8");
      expect(source).toContain("<ConfirmDeleteDialog");
    });
  }

  it("products delete button opens the dialog instead of deleting", () => {
    const source = readFileSync(join(DASHBOARD, "products/+Page.tsx"), "utf8");
    expect(source).not.toMatch(/onClick=\{\(\) => handleDeleteProduct\(/);
  });
});
