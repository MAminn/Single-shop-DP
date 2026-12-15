import { describe, expect, it } from "vitest";
import {
  formatNotesLine,
  inspirationBrand,
  nicheBrands,
  splitHeadline,
  stripColorTags,
} from "#root/components/template-system/minimal/nicheHelpers";

describe("niche helpers", () => {
  it("strips colour tags", () => {
    expect(stripColorTags("[color:#c00]Imperial Valley[/color] by Gissah")).toBe("Imperial Valley by Gissah");
  });
  it("finds the brand after the last 'by'", () => {
    expect(inspirationBrand("Imperial Valley by Gissah")).toBe("Gissah");
    expect(inspirationBrand("Megamare by Orto Parisi")).toBe("Orto Parisi");
    expect(inspirationBrand("Just a name")).toBeNull();
    expect(inspirationBrand(null)).toBeNull();
  });
  it("lists unique brands in first-seen order", () => {
    expect(
      nicheBrands([
        { inspiredBy: "A by Gissah" },
        { inspiredBy: "B by Orto Parisi" },
        { inspiredBy: "C by gissah" },
        { inspiredBy: null },
      ]),
    ).toEqual(["Gissah", "Orto Parisi"]);
  });
  it("formats the notes line with up to three notes", () => {
    expect(formatNotesLine({ topNotes: "Davana, Italian bergamot, Pink pepper, Rose" })).toBe(
      "Davana · Italian bergamot · Pink pepper",
    );
    expect(formatNotesLine({ middleNotes: "Rose" })).toBe("Rose");
    expect(formatNotesLine(null)).toBeNull();
  });
  it("splits the headline into two lines", () => {
    expect(splitHeadline("Rare houses. Same EGP 650.")).toEqual(["Rare houses.", "Same EGP 650."]);
    expect(splitHeadline("Niche Perfumes")).toEqual(["Niche Perfumes", null]);
  });
});
