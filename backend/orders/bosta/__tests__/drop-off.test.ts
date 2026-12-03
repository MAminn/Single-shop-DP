import { describe, expect, it } from "vitest";
import { areaChanged } from "#root/backend/orders/edit-order/service";
import { buildBostaDropOff } from "../drop-off";

const order = {
  shippingAddress: "Green valley compound, Rabwa street (Bldg Villa 44)",
  shippingCity: "El Sherouk",
  shippingState: "Cairo",
  shippingDistrict: "",
  bostaDistrictId: null,
};

describe("buildBostaDropOff", () => {
  // Order 5156742410: online-paid orders reached Bosta with these swapped.
  it("sends the governorate as Bosta's city and the city as the area", () => {
    const dropOff = buildBostaDropOff(order);
    expect(dropOff.city).toBe("Cairo");
    expect(dropOff.zone).toBe("El Sherouk");
  });

  it("passes the picked area ID through", () => {
    expect(buildBostaDropOff({ ...order, bostaDistrictId: "abc" }).districtId).toBe("abc");
  });

  it("falls back to the city when no governorate was stored", () => {
    expect(buildBostaDropOff({ ...order, shippingState: "" }).city).toBe("El Sherouk");
  });
});

describe("areaChanged", () => {
  it("is false when an edit leaves the area alone", () => {
    expect(areaChanged({ shippingCity: "El Sherouk", shippingState: "Cairo" }, order)).toBe(false);
    expect(areaChanged({}, order)).toBe(false);
  });

  it("is true when the city or governorate is edited", () => {
    expect(areaChanged({ shippingCity: "Maadi" }, order)).toBe(true);
    expect(areaChanged({ shippingState: "Giza" }, order)).toBe(true);
  });
});
