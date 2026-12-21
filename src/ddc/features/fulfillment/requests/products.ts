/** Catalog entry offered by the request item search. */
export type ProductOption = {
  code: string;
  name: string;
  unit: string;
  /** D365 item status when the product master carries one, else "". */
  status: string;
  /** Discontinued / blocked items are hidden from search but still resolvable. */
  inactive: boolean;
};

type Fields = Record<string, unknown>;

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";

const object = (value: unknown): Fields =>
  value && typeof value === "object" ? (value as Fields) : {};

const STATUS_KEYS = [
  "status",
  "item_status",
  "lifecycle_state",
  "ProductLifecycleStateId",
];
const INACTIVE =
  /discontinu|obsolete|inactive|blocked|stopped|end.?of.?life|ยกเลิก|เลิกผลิต|ระงับ/i;

function d365Status(custom: Fields): string {
  const d365 = object(custom.d365_master ?? custom.d365);
  for (const key of STATUS_KEYS) {
    const value = text(d365[key]);
    if (value) return value;
  }
  return "";
}

export function productOption(row: Fields): ProductOption | null {
  const code = text(row.part_number);
  if (!code) return null;
  const custom = object(row.custom_fields);
  const master = object(custom.agriculture_master);
  const status = d365Status(custom);
  return {
    code,
    name: text(row.name) || text(master.ItemName),
    unit: text(row.uom) || text(master.Unit),
    status,
    inactive: INACTIVE.test(status),
  };
}

/** Catalog rows to unique options by item code (first row wins). */
export function productOptions(rows: Fields[] | undefined): ProductOption[] {
  const seen = new Set<string>();
  const options: ProductOption[] = [];
  for (const row of rows ?? []) {
    const option = productOption(row);
    const key = option?.code.toLowerCase();
    if (!option || !key || seen.has(key)) continue;
    seen.add(key);
    options.push(option);
  }
  return options;
}

export function findProduct(
  options: ProductOption[],
  code: string,
): ProductOption | undefined {
  const key = code.trim().toLowerCase();
  return key ? options.find((o) => o.code.toLowerCase() === key) : undefined;
}

/**
 * Active products whose code or name contains every query word; code-prefix
 * matches rank first. An empty query lists the first `limit` products.
 */
export function searchProducts(
  options: ProductOption[],
  query: string,
  limit = 8,
): ProductOption[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const hits = options.filter((o) => {
    if (o.inactive) return false;
    const hay = (o.code + " " + o.name).toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const rank = (o: ProductOption) =>
    first && o.code.toLowerCase().startsWith(first) ? 0 : 1;
  return hits
    .map((o, i) => ({ o, i }))
    .sort((a, b) => rank(a.o) - rank(b.o) || a.i - b.i)
    .slice(0, limit)
    .map(({ o }) => o);
}
