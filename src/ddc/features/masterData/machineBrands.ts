/**
 * Merges the two overlapping brand tables into one "แบรนด์เครื่องจักร" list:
 * `manufacturers` (machine makers used by machine models) is the primary
 * source; legacy `brands` rows with the same name are folded into it and the
 * rest are listed as product brands so nothing is hidden.
 */

export interface ManufacturerRow {
  id: string | number;
  name?: string | null;
  country?: string | null;
  is_active?: boolean | null;
}

export interface BrandRow {
  id: string | number;
  code?: string | null;
  name?: string | null;
  owner_type?: string | null;
  is_active?: boolean | null;
}

export interface MachineModelRow {
  manufacturer_id?: string | number | null;
}

export interface MachineBrand {
  key: string;
  name: string;
  country: string | null;
  active: boolean;
  modelCount: number;
  manufacturerId: string | number | null;
  brandId: string | number | null;
  brandCode: string | null;
  ownerType: string | null;
}

export const brandKey = (name: unknown) =>
  String(name ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

export function mergeMachineBrands(
  manufacturers: readonly ManufacturerRow[],
  brands: readonly BrandRow[],
  models: readonly MachineModelRow[],
): MachineBrand[] {
  const modelCounts = new Map<string, number>();
  for (const model of models) {
    if (model.manufacturer_id == null) continue;
    const id = String(model.manufacturer_id);
    modelCounts.set(id, (modelCounts.get(id) ?? 0) + 1);
  }
  const merged = new Map<string, MachineBrand>();
  for (const row of manufacturers) {
    const name = String(row.name ?? "").trim();
    const key = brandKey(name) || `manufacturer:${row.id}`;
    if (merged.has(key)) continue;
    merged.set(key, {
      key,
      name: name || `#${row.id}`,
      country: row.country?.trim() || null,
      active: row.is_active !== false,
      modelCount: modelCounts.get(String(row.id)) ?? 0,
      manufacturerId: row.id,
      brandId: null,
      brandCode: null,
      ownerType: null,
    });
  }
  for (const row of brands) {
    const name = String(row.name ?? "").trim();
    const key = brandKey(name) || `brand:${row.id}`;
    const existing = merged.get(key);
    if (existing) {
      if (existing.brandId == null) {
        existing.brandId = row.id;
        existing.brandCode = row.code?.trim() || null;
        existing.ownerType = row.owner_type ?? null;
      }
      continue;
    }
    merged.set(key, {
      key,
      name: name || row.code?.trim() || `#${row.id}`,
      country: null,
      active: row.is_active !== false,
      modelCount: 0,
      manufacturerId: null,
      brandId: row.id,
      brandCode: row.code?.trim() || null,
      ownerType: row.owner_type ?? null,
    });
  }
  return [...merged.values()].sort(
    (a, b) =>
      Number(b.active) - Number(a.active) ||
      b.modelCount - a.modelCount ||
      a.name.localeCompare(b.name, "th"),
  );
}

/** Case-insensitive search on name, code and country. */
export function filterMachineBrands(
  rows: readonly MachineBrand[],
  query: string,
): MachineBrand[] {
  const q = brandKey(query);
  if (!q) return [...rows];
  return rows.filter((row) =>
    [row.name, row.brandCode, row.country].some((value) =>
      brandKey(value).includes(q),
    ),
  );
}
