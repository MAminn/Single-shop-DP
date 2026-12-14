import { describe, it, expect } from "vitest";
import { translations } from "#root/lib/i18n/translations";

// t() returns the key itself when a translation is missing, so a missing key
// shows up on the page as the raw key text.
describe("cart strings exist in both languages", () => {
  for (const key of ["cart.title", "cart.checkout", "cart.subtotal", "cart.total"]) {
    it(`${key}`, () => {
      expect(translations.en[key]).toBeTruthy();
      expect(translations.ar[key]).toBeTruthy();
    });
  }
});
