import { describe, expect, it } from "vitest";
import { filterAreaOptions } from "../area-text";
import { areaErrors, cityOptions, governorateOptions } from "../area-options";

const cities = [
  {
    cityId: "1",
    cityName: "Cairo",
    cityOtherName: "القاهره",
    zones: [
      {
        zoneName: "ElShorouk",
        zoneOtherName: "الشروق",
        districts: [{ districtId: "d1", districtName: "AlWadi Compund (ElShorouk)" }],
      },
    ],
  },
  { cityId: "2", cityName: "Giza", zones: [] },
];

describe("area options", () => {
  it("lists governorates", () => {
    expect(governorateOptions(cities).map((o) => o.label)).toEqual(["Cairo", "Giza"]);
  });

  it("only lists areas of the chosen governorate, keyed by Bosta's ID", () => {
    expect(cityOptions(cities, "Cairo").map((o) => o.id)).toEqual(["d1"]);
    expect(cityOptions(cities, "Giza")).toEqual([]);
    expect(cityOptions(cities, "")).toEqual([]);
  });

  it("finds an area by its zone name", () => {
    expect(filterAreaOptions(cityOptions(cities, "Cairo"), "el sherouk")).toHaveLength(1);
  });
});

describe("areaErrors", () => {
  const typed = { state: "Cairo", city: "El Sherouk", districtId: "" };

  it("requires a pick from the list when the list is loaded", () => {
    expect(areaErrors("ready", typed)).toEqual({ city: "city" });
    expect(areaErrors("ready", { ...typed, districtId: "d1" })).toEqual({});
  });

  it("accepts typed text when Bosta's list is unavailable", () => {
    expect(areaErrors("unavailable", typed)).toEqual({});
    expect(areaErrors("unavailable", { ...typed, city: " " })).toEqual({ city: "city" });
  });
});
