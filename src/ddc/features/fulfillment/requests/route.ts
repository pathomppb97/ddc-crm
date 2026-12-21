/** URL state of the "SO requests" tab inside `#/fulfillment`. */
export type RequestRoute = {
  /** True when the requests tab (not the order register) should render. */
  view: boolean;
  /** CRM company id to prefill / filter by (`company`, else `companyId`). */
  company: string | null;
  /** D365 item code to prefill on the first new-request line. */
  item: string | null;
  creating: boolean;
  requestKey: string | null;
};

const value = (params: URLSearchParams, key: string) =>
  params.get(key)?.trim() || null;

/**
 * Reads request deep links such as
 * `/fulfillment?tab=requests&new=1&company=42&item=AB12` (visits, Customer 360,
 * catalog). `new=1` alone is enough to open the form.
 */
export function requestRoute(params: URLSearchParams): RequestRoute {
  const creating = params.get("new") === "1";
  return {
    view:
      params.get("tab") === "requests" ||
      params.has("lane") ||
      params.has("request") ||
      creating,
    company: value(params, "company") ?? value(params, "companyId"),
    item: value(params, "item"),
    creating,
    requestKey: value(params, "request"),
  };
}
