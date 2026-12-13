import { describe, it, expect } from "vitest";
import { buildInfoBoxes, splitNotes } from "../info-boxes";

describe("buildInfoBoxes", () => {
  it("returns nothing when the product has no fragrance info", () => {
    expect(buildInfoBoxes(undefined, false)).toEqual([]);
  });

  it("leaves out boxes with no value", () => {
    const boxes = buildInfoBoxes({ longevity: "8-10 hrs", concentration: " " }, false);
    expect(boxes).toEqual([{ key: "lasts", label: "Lasts", value: "8-10 hrs" }]);
  });

  it("keeps the order Lasts, Intensity, Concentration, Wear it", () => {
    const boxes = buildInfoBoxes(
      { whenToUse: "Evenings", concentration: "EDP", scentIntensity: "Strong", longevity: "9h" },
      false,
    );
    expect(boxes.map((b) => b.label)).toEqual([
      "Lasts",
      "Intensity",
      "Concentration",
      "Wear it",
    ]);
  });

  it("uses Arabic text when available and falls back to English", () => {
    const boxes = buildInfoBoxes({ longevity: "9h", longevityAr: "٩ ساعات", whenToUse: "Evenings" }, true);
    expect(boxes[0]).toMatchObject({ label: "الثبات", value: "٩ ساعات" });
    expect(boxes[1]).toMatchObject({ value: "Evenings" });
  });
});

describe("splitNotes", () => {
  it("splits commas, Arabic commas and new lines", () => {
    expect(splitNotes("Bergamot, Lemon\nPink Pepper،Oud")).toEqual([
      "Bergamot",
      "Lemon",
      "Pink Pepper",
      "Oud",
    ]);
  });
  it("handles empty", () => {
    expect(splitNotes(undefined)).toEqual([]);
  });
});
