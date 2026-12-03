/** Turns Bosta's city → zone → district tree into combobox options. */

export interface AreaCity {
  cityId: string;
  cityName: string;
  cityOtherName?: string;
  zones: Array<{
    zoneName: string;
    zoneOtherName?: string;
    districts: Array<{
      districtId: string;
      districtName: string;
      districtOtherName?: string;
    }>;
  }>;
}

export interface AreaOption {
  id: string;
  label: string;
  hint: string;
  /** Searched text; the option's own name comes first. */
  keywords: string[];
}

const present = (values: Array<string | undefined>) =>
  values.filter((v): v is string => !!v);

export function governorateOptions(cities: AreaCity[]): AreaOption[] {
  return cities.map((city) => ({
    id: city.cityName,
    label: city.cityName,
    hint: city.cityOtherName ?? "",
    keywords: present([city.cityName, city.cityOtherName]),
  }));
}

export function cityOptions(cities: AreaCity[], governorate: string): AreaOption[] {
  const found = cities.find((c) => c.cityName === governorate);
  return (found?.zones ?? []).flatMap((zone) =>
    zone.districts.map((district) => ({
      id: district.districtId,
      label: district.districtName,
      hint: present([
        zone.zoneName === district.districtName ? undefined : zone.zoneName,
        district.districtOtherName,
      ]).join(" · "),
      keywords: present([
        district.districtName,
        district.districtOtherName,
        zone.zoneName,
        zone.zoneOtherName,
      ]),
    })),
  );
}

export type AreaStatus = "loading" | "ready" | "unavailable";

/**
 * Checkout validation. When Bosta's list is loaded both fields must be picked
 * from it; when it can't be loaded, typed text is accepted and the order is
 * held for an admin if it doesn't match.
 */
export function areaErrors(
  status: AreaStatus,
  value: { state: string; city: string; districtId: string },
): { state?: "governorate"; city?: "city" } {
  const errors: { state?: "governorate"; city?: "city" } = {};
  if (status === "ready") {
    if (!value.state) errors.state = "governorate";
    if (!value.districtId) errors.city = "city";
  } else if (!value.city.trim()) {
    errors.city = "city";
  }
  return errors;
}
