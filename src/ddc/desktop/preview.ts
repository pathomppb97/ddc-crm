import { createContext, useContext } from "react";

export const PreviewContext = createContext<((path: string) => void) | null>(
  null,
);
export const usePreview = () => useContext(PreviewContext);

const record =
  /^\/(companies|products|customer_samples|machine_models|product_machine_applications|service_cases|dev_projects|activities|contacts|action_items|quotations|rfqs|leads)\/[^/]+\/show\/?$/;
export function isPreview(path: string, from: string) {
  const [name, search = ""] = path.split("?");
  if (record.test(name)) return true;
  if (
    name === "/activities/create" &&
    (from === "/calendar" || from === "/work")
  )
    return true;
  const query = new URLSearchParams(search);
  if (name === "/fulfillment")
    return (
      !query.has("new") &&
      !query.has("panel") &&
      (query.has("order") ||
        query.has("request") ||
        query.has("status") ||
        query.has("companyId"))
    );
  if (name === "/reports") return from === "/" || from === "/analytics";
  if (name === "/companies" || name === "/action_items")
    return query.has("filter");
  if (name === "/calendar" && query.get("view") === "overdue")
    return from === "/";
  if (from === "/work" && ["/customer_samples", "/calendar"].includes(name))
    return true;
  return false;
}
