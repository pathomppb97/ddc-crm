import records from "./catalogMedia.json";

export interface CatalogMedia {
  sku: string;
  name: string;
  kind: "illustration" | "cad";
  source: string;
  src: string;
}

const files = import.meta.glob<string>("../assets/part-renders/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

export function catalogMedia(partNumber: unknown): CatalogMedia | undefined {
  if (typeof partNumber !== "string") return;
  const sku = partNumber.trim().toUpperCase();
  if (!Object.hasOwn(records, sku)) return;
  const entry = records[sku as keyof typeof records];
  if (entry.file !== sku + ".webp") return;
  const src = files["../assets/part-renders/" + entry.file];
  const kind = entry.kind;
  if (!src || (kind !== "illustration" && kind !== "cad")) return;
  return { sku, src, kind, source: entry.source, name: entry.name };
}
