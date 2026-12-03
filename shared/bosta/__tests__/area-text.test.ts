import { describe, expect, it } from "vitest";
import { areaKey, filterAreaOptions } from "../area-text";

describe("areaKey", () => {
  it("ignores spacing, the El/Al article and Arabic letter variants", () => {
    expect(areaKey("El Maadi")).toBe(areaKey("ElMaadi"));
    expect(areaKey("القاهرة")).toBe(areaKey("القاهره"));
    expect(areaKey("الإسكندرية")).toBe(areaKey("الاسكندريه"));
  });

  it("keeps genuinely different spellings different", () => {
    expect(areaKey("El Sherouk")).not.toBe(areaKey("ElShorouk"));
  });
});

describe("filterAreaOptions", () => {
  const options = [
    { id: "a", keywords: ["15 May"] },
    { id: "b", keywords: ["100 meter Area (ElShorouk)", "ElShorouk", "الشروق"] },
    { id: "c", keywords: ["ElShorouk", "الشروق"] },
  ];
  const ids = (query: string) => filterAreaOptions(options, query).map((o) => o.id);

  it("lists everything for an empty query", () => {
    expect(ids("")).toEqual(["a", "b", "c"]);
  });

  it("puts the exact name first", () => {
    expect(ids("el shorouk")[0]).toBe("c");
  });

  it("searches Arabic names", () => {
    expect(ids("الشروق")).toContain("b");
  });

  it("still suggests Shorouk when the customer types Sherouk", () => {
    expect(ids("El Sherouk")).toEqual(["b", "c"]);
  });

  it("does not suggest places that only share consonants", () => {
    const sharkeya = [{ id: "x", keywords: ["Ein Shams Sharkeya"] }];
    expect(filterAreaOptions(sharkeya, "el sherouk")).toEqual([]);
  });

  it("returns nothing for an unknown place", () => {
    expect(ids("zzzzqq")).toEqual([]);
  });
});
