import provinces from "./provinces.json";

const normalize = (s: string) =>
  s
    .trim()
    .replace(/^(จังหวัด|จ\.)\s*/, "")
    .replace(/\s/g, "")
    .toLowerCase();
const keys = new Map(
  provinces.flatMap((p) =>
    [p.th, p.en].map((n) => [normalize(n), p.th] as const),
  ),
);
keys.set("กทม", "กรุงเทพมหานคร");
keys.set("กรุงเทพฯ", "กรุงเทพมหานคร");
export function provinceName(name: unknown) {
  return keys.get(normalize(String(name ?? ""))) ?? "";
}
