import { areaKey } from "#root/shared/bosta/area-text";

const BOSTA_API_BASE = "https://app.bosta.co/api/v2";
const DEFAULT_EGYPT_COUNTRY_ID = "60e4482c7cb7d4bc4849c4d5";

function getBostaApiKey(): string | null {
  return process.env.SYN_BOSTA_KEY ?? null;
}

export interface BostaDistrictEntry {
  cityId: string;
  cityCode: string;
  cityName: string;
  cityOtherName?: string;
  zoneId: string;
  zoneName: string;
  zoneOtherName?: string;
  districtId: string;
  districtName: string;
  districtOtherName?: string;
}

/** Full drop-off shape for Bosta create-delivery API. */
export interface BostaResolvedDropOffAddress {
  city: string;
  zoneId: string;
  districtId: string;
  firstLine: string;
  secondLine: string;
  buildingNumber: string;
  floor: string;
  apartment: string;
}

export interface BostaCheckoutDistrict {
  districtId: string;
  districtName: string;
  districtOtherName?: string;
}

export interface BostaCheckoutZone {
  zoneId: string;
  zoneName: string;
  zoneOtherName?: string;
  districts: BostaCheckoutDistrict[];
}

export interface BostaCheckoutCity {
  cityId: string;
  cityName: string;
  cityOtherName?: string;
  zones: BostaCheckoutZone[];
}

let cachedDistricts: BostaDistrictEntry[] | null = null;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function pickString(obj: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return undefined;
}

function flattenDistrictsPayload(payload: unknown): BostaDistrictEntry[] {
  const entries: BostaDistrictEntry[] = [];
  const root = asRecord(payload);
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(root?.data)
      ? root!.data
      : Array.isArray(root?.result)
        ? root!.result
        : [];

  for (const cityItem of list) {
    const cityRec = asRecord(cityItem);
    if (!cityRec) continue;

    const cityName = pickString(cityRec, "cityName", "name", "cityNameEn", "nameEn") ?? "Unknown";
    const cityOtherName = pickString(cityRec, "cityOtherName");
    const cityCode = pickString(cityRec, "cityCode", "code") ?? "";
    const cityId = pickString(cityRec, "cityId", "_id", "id") ?? "";

    const districts = Array.isArray(cityRec.districts)
      ? cityRec.districts
      : Array.isArray(cityRec.zones)
        ? cityRec.zones
        : [];

    for (const districtItem of districts) {
      const dRec = asRecord(districtItem);
      if (!dRec) continue;

      const districtId = pickString(dRec, "districtId");
      const districtName = pickString(dRec, "districtName", "name", "nameEn");
      const districtOtherName = pickString(dRec, "districtOtherName");
      const zoneName = pickString(dRec, "zoneName", "zone") ?? districtName;
      const zoneOtherName = pickString(dRec, "zoneOtherName");
      const zoneId = pickString(dRec, "zoneId") ?? "";

      if (!districtId || !districtName || !cityCode || !zoneId) continue;
      // Bosta lists some districts it will not deliver to.
      if (dRec.dropOffAvailability === false) continue;

      entries.push({
        cityId,
        cityCode,
        cityName,
        cityOtherName,
        zoneId,
        zoneName: zoneName ?? districtName,
        zoneOtherName,
        districtId,
        districtName,
        districtOtherName,
      });
    }
  }

  return entries;
}

async function loadDistricts(): Promise<BostaDistrictEntry[]> {
  const now = Date.now();
  if (cachedDistricts && now - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedDistricts;
  }

  const apiKey = getBostaApiKey();
  if (!apiKey) return [];

  const countryId = process.env.BOSTA_EGYPT_COUNTRY_ID ?? DEFAULT_EGYPT_COUNTRY_ID;
  const res = await fetch(
    `${BOSTA_API_BASE}/cities/getAllDistricts?countryId=${encodeURIComponent(countryId)}`,
    {
      headers: { Authorization: apiKey },
    },
  );

  const payload = await res.json();
  if (!res.ok) {
    const msg =
      (asRecord(payload)?.message as string | undefined) ??
      `Bosta districts API error ${res.status}`;
    throw new Error(msg);
  }

  cachedDistricts = flattenDistrictsPayload(payload);
  cacheLoadedAt = now;
  return cachedDistricts;
}

function hasKey(key: string, ...names: Array<string | undefined>): boolean {
  return names.some((name) => !!name && areaKey(name) === key);
}

/**
 * Resolve typed text to a Bosta district only when there is exactly one
 * possible answer. It never guesses: no partial matches, no searching other
 * governorates, no "first district in the city" fallback. `undefined` means a
 * human has to pick the area.
 */
export function findDistrictMatch(
  districts: BostaDistrictEntry[],
  city: string,
  areaHint: string,
  districtHint?: string,
): BostaDistrictEntry | undefined {
  const cityKey = areaKey(city);
  if (!cityKey) return undefined;
  const inCity = districts.filter((d) =>
    hasKey(cityKey, d.cityName, d.cityOtherName, d.cityCode),
  );

  for (const hint of [districtHint, areaHint]) {
    const key = areaKey(hint);
    if (!key) continue;

    const isZone = (d: BostaDistrictEntry) =>
      hasKey(key, d.zoneName, d.zoneOtherName);
    const byName = inCity.filter((d) =>
      hasKey(key, d.districtName, d.districtOtherName),
    );

    if (byName.length === 1) return byName[0];
    if (byName.length > 1) {
      const sameZone = byName.filter(isZone);
      return sameZone.length === 1 ? sameZone[0] : undefined;
    }

    const byZone = inCity.filter(isZone);
    if (byZone.length === 1) return byZone[0];
  }

  return undefined;
}

/** Group flat district rows into city → zone → district tree for checkout UI. */
export async function getBostaCheckoutLocations(): Promise<BostaCheckoutCity[]> {
  const entries = await loadDistricts();
  const cityMap = new Map<string, BostaCheckoutCity>();

  for (const entry of entries) {
    let city = cityMap.get(entry.cityId);
    if (!city) {
      city = {
        cityId: entry.cityId,
        cityName: entry.cityName,
        cityOtherName: entry.cityOtherName,
        zones: [],
      };
      cityMap.set(entry.cityId, city);
    }

    let zone = city.zones.find((z) => z.zoneId === entry.zoneId);
    if (!zone) {
      zone = {
        zoneId: entry.zoneId,
        zoneName: entry.zoneName,
        zoneOtherName: entry.zoneOtherName,
        districts: [],
      };
      city.zones.push(zone);
    }

    if (!zone.districts.some((d) => d.districtId === entry.districtId)) {
      zone.districts.push({
        districtId: entry.districtId,
        districtName: entry.districtName,
        districtOtherName: entry.districtOtherName,
      });
    }
  }

  return [...cityMap.values()]
    .map((city) => ({
      ...city,
      zones: city.zones
        .map((zone) => ({
          ...zone,
          districts: [...zone.districts].sort((a, b) =>
            a.districtName.localeCompare(b.districtName),
          ),
        }))
        .sort((a, b) => a.zoneName.localeCompare(b.zoneName)),
    }))
    .sort((a, b) => a.cityName.localeCompare(b.cityName));
}

export async function findBostaDistrictById(
  districtId: string,
): Promise<BostaDistrictEntry | undefined> {
  const districts = await loadDistricts();
  return districts.find((d) => d.districtId === districtId);
}

/**
 * Build a Bosta-compatible dropOffAddress (city name + zone + districtId + firstLine).
 * Throws when the area is not certain, so the order is held for an admin.
 */
export async function resolveBostaDropOffAddress(input: {
  city: string;
  zone?: string | null;
  districtHint?: string | null;
  firstLine: string;
  districtId?: string | null;
  buildingNumber?: string | null;
  apartment?: string | null;
  floor?: string | null;
}): Promise<BostaResolvedDropOffAddress> {
  const firstLine = input.firstLine.trim();
  const city = input.city.trim();
  const zoneHint = input.zone?.trim() ?? "";
  const districtHint = input.districtHint?.trim() ?? "";

  let districts: BostaDistrictEntry[];
  try {
    districts = await loadDistricts();
  } catch (err) {
    console.warn("[Bosta] Could not load districts list:", err);
    throw new Error("[Bosta] Could not load Bosta's area list. Try sending again.");
  }

  const pickedId = input.districtId?.trim();
  const match =
    (pickedId ? districts.find((d) => d.districtId === pickedId) : undefined) ??
    findDistrictMatch(districts, city, zoneHint, districtHint);

  if (!match) {
    throw new Error(
      `Address needs review: "${zoneHint || districtHint}" in "${city}" doesn't match one Bosta area. Pick the area on the order, then send it.`,
    );
  }

  return {
    city: match.cityName,
    zoneId: match.zoneId,
    districtId: match.districtId,
    firstLine,
    secondLine: firstLine,
    buildingNumber: input.buildingNumber?.trim() || "1",
    floor: input.floor?.trim() || "1",
    apartment: input.apartment?.trim() || "1",
  };
}
