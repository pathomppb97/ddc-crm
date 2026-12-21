import { createContext, useContext } from "react";
import { UI_RESOURCE_DEFS } from "../resources/registry";

export const PreviewContext = createContext<((path: string) => void) | null>(
  null,
);
export const usePreview = () => useContext(PreviewContext);
const registered = new Set(UI_RESOURCE_DEFS.map((def) => def.name));
const record = /^\/([a-z_0-9]+)\/[^/]+\/show\/?$/;
export function isRecordPreview(path: string) {
  const resource = record.exec(path.split("?")[0])?.[1];
  return (
    !!resource &&
    (registered.has(resource) ||
      resource === "contacts" ||
      resource === "deals")
  );
}
export function isPreview(path: string, from: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  const [name, search = ""] = path.split("?");
  if (isRecordPreview(name)) return true;
  const query = new URLSearchParams(search);
  if (name === "/activities/create")
    return ["/calendar", "/timeline", "/work"].includes(from);
  if (name === "/fulfillment") {
    if (query.has("new") || query.has("panel") || query.has("create"))
      return false;
    return (
      from !== name ||
      [
        "order",
        "so",
        "request",
        "shipment",
        "companyId",
        "status",
        "erpOrders",
      ].some((key) => query.has(key))
    );
  }
  if (name === "/work") return query.has("step") || query.has("full");
  if (name === "/calendar")
    return (
      from !== name ||
      query.has("view") ||
      query.has("period") ||
      query.has("mode")
    );
  if (
    [
      "/coverage",
      "/catalog",
      "/timeline",
      "/reports",
      "/lan-account",
      "/permissions",
      "/erp-integration",
    ].includes(name)
  )
    return name !== from;
  if (query.has("filter") || name !== from)
    return (
      registered.has(name.slice(1)) || name === "/contacts" || name === "/deals"
    );
  return false;
}
