import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("users page role dropdowns", () => {
  it("offer the viewer role in both create and edit", () => {
    const src = readFileSync("pages/dashboard/users/+Page.tsx", "utf8");
    expect(src.match(/<SelectItem value="viewer">/g)?.length).toBe(2);
  });
});
