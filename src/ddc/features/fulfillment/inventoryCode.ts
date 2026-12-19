// Exact legacy order descriptions checked against D365 ddc SO lines and product names.
// Do not infer substitutes from quantity, dimensions alone or display order.
const aliases = new Map<string, string>([
  // SSO2620668, SSO2621831 and SSO2622062
  ["ใบมีดตัดโคนอ้อย 5 มม. 16°", "1DD05012"],
  ["ใบมีดตัดโคนอ้อย 4 มม. 20°", "1DD05011"],
  ["ใบมีดสับท่อน CASE 65×845×8 มม.", "1DD05026"],
  ["ใบมีดสับท่อน JD570 95×910×8 มม.", "1DD05028"],
  // SSO2621830 and SSO2620603
  ["Adaptor Pinion", "1DD17005"],
  // SSO2621636
  ["Sprocket JD 11T HUB", "1DD14652"],
  ["Sprocket JD 17T", "1DD14653"],
  ["Sprocket JD 17T HUB", "1DD14654"],
  ["Sprocket CASE 11T", "1DD14001"],
  ["Sprocket CASE 15T HUB", "1DD14002"],
  ["Sprocket CASE 19T", "1DD14003"],
]);
export function inventoryCode(part: string) {
  const value = part.trim();
  return (
    aliases.get(value) ?? (/^[A-Za-z0-9._-]{1,40}$/.test(value) ? value : "")
  );
}
