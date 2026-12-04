import { CoreAdminContext } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ErpReadPage } from "./ErpReadPage";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const viewDashboard = () =>
  render(
    <CoreAdminContext>
      <ErpReadPage />
    </CoreAdminContext>,
  );
const page = (record: string, cursor: string | null = null) =>
  Response.json({
    columns: [{ key: "id", label: "Item" }],
    rows: record ? [{ id: record }] : [],
    nextCursor: cursor,
    readAt: "2026-12-04T07:00:00.000Z",
  });
const configured = () =>
  Response.json({ configured: true, mode: "application" });
const denied = (status: number, error: string, code?: string) =>
  Response.json({ error, code }, { status });

describe("ERP live dashboard", () => {
  it("shows the setup state without initiating ERP reads", async () => {
    const fetch = vi.fn(async () =>
      Response.json({ configured: false, mode: "application" }),
    );
    vi.stubGlobal("fetch", fetch);
    const view = await viewDashboard();
    await expect
      .element(view.getByText(/ERP application setup is incomplete/i))
      .toBeVisible();
    expect(fetch.mock.calls).toHaveLength(1);
    await expect
      .element(view.getByRole("button", { name: "Connect Microsoft account" }))
      .not.toBeInTheDocument();
  });

  it("loads all three real API routes on connection with independent stale, denied and empty results", async () => {
    const requested: string[] = [];
    let fail = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/erp/status") return configured();
        const domain = new URL(url, location.origin).searchParams.get(
          "domain",
        )!;
        requested.push(domain);
        if (fail && domain === "products") return denied(503, "ERP busy");
        if (fail && domain === "customers")
          return denied(403, "ERP role denied");
        return page(domain === "stock" ? "" : domain);
      }),
    );
    const view = await viewDashboard();
    await expect
      .element(view.getByRole("cell", { name: "products" }))
      .toBeVisible();
    expect(requested).toEqual(["products", "customers", "stock"]);
    const cards = view.getByRole("region", { name: /ERP dashboard/ }).element();
    expect(cards.querySelectorAll("time")).toHaveLength(3);
    const first = cards.querySelector("time")!;
    expect(first.dateTime).toBe("2026-12-04T07:00:00.000Z");
    const expected = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "Asia/Bangkok",
    }).format(new Date(first.dateTime));
    expect(first.textContent).toBe(expected);
    fail = true;
    await view.getByRole("button", { name: "Refresh ERP data" }).click();
    await expect
      .element(view.getByRole("alert"))
      .toHaveTextContent("Last successful data · stale · ERP busy");
    await expect
      .element(view.getByRole("cell", { name: "products" }))
      .toBeVisible();
    expect(cards.querySelector("time")!.dateTime).toBe(first.dateTime);
    await view.getByRole("button", { name: "Customers", exact: true }).click();
    await expect
      .element(view.getByRole("alert"))
      .toHaveTextContent("Access denied · ERP role denied");
    await expect.element(view.getByRole("table")).not.toBeInTheDocument();
    await view.getByRole("button", { name: "On-hand stock" }).click();
    await expect
      .element(view.getByText("ERP returned no rows for this request."))
      .toBeVisible();
    expect(cards.querySelectorAll("time")).toHaveLength(2);
  });

  it("retries an opaque cursor and keeps expanded rows stable while polling only the first page", async () => {
    const cursor = "A/ +&9";
    let attempts = 0;
    let version = 1;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) => {
        if (path === "/api/erp/status") return configured();
        const params = new URL(path, location.origin).searchParams;
        if (params.get("domain") !== "products") return page("");
        const after = params.get("after");
        if (after === null) return page("first-" + version, cursor);
        if (after === "last") return page("");
        expect(after).toBe(cursor);
        if (++attempts === 1) return denied(503, "Retry later");
        return page("second-" + version, "last");
      }),
    );
    const view = await viewDashboard();
    const next = view.getByRole("button", { name: "Load more rows" });
    await next.click();
    await expect
      .element(view.getByRole("alert"))
      .toHaveTextContent("Last successful data · stale · Retry later");
    await expect
      .element(view.getByRole("cell", { name: "first-1" }))
      .toBeVisible();
    await next.click();
    await expect
      .element(view.getByRole("cell", { name: "second-1" }))
      .toBeVisible();
    await next.click();
    await expect.element(next).not.toBeInTheDocument();
    version = 2;
    await view.getByRole("button", { name: "Refresh ERP data" }).click();
    await expect
      .element(view.getByRole("cell", { name: "second-1" }))
      .toBeVisible();
    expect(
      [...view.getByRole("table").element().querySelectorAll("td")].map(
        (cell) => cell.textContent,
      ),
    ).toEqual(["first-1", "second-1"]);
    expect(attempts).toBe(2);
    await view
      .getByRole("button", { name: "Return to live first page" })
      .click();
    await expect
      .element(view.getByRole("cell", { name: "first-2" }))
      .toBeVisible();
    await expect
      .element(view.getByRole("cell", { name: "second-1" }))
      .not.toBeInTheDocument();
  });

  it("uses only same-origin GET requests for each new CRM session without an employee flow", async () => {
    const requests: string[] = [];
    let version = 1;
    const beginPopup = vi.spyOn(window, "open");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string, init: RequestInit) => {
        expect(init.method).toBe("GET");
        expect(init.credentials).toBe("same-origin");
        requests.push(path);
        if (path === "/api/erp/status") return configured();
        expect(path).toMatch(
          /^\/api\/erp\/read\?domain=(products|customers|stock)$/,
        );
        return page("employee-session-" + version);
      }),
    );
    const first = await viewDashboard();
    await expect
      .element(first.getByRole("cell", { name: "employee-session-1" }))
      .toBeVisible();
    await first.unmount();
    version = 2;
    const second = await viewDashboard();
    await expect
      .element(second.getByRole("cell", { name: "employee-session-2" }))
      .toBeVisible();
    expect(requests).toEqual(
      Array(2)
        .fill([
          "/api/erp/status",
          "/api/erp/read?domain=products",
          "/api/erp/read?domain=customers",
          "/api/erp/read?domain=stock",
        ])
        .flat(),
    );
    expect(beginPopup).not.toHaveBeenCalled();
    await expect
      .element(second.getByRole("button", { name: /Microsoft/ }))
      .not.toBeInTheDocument();
  });

  it("surfaces credential and permission errors, clears rows and only retries them manually", async () => {
    const interval = vi.spyOn(window, "setInterval");
    const counts = { products: 0, customers: 0, stock: 0 };
    let fail = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) => {
        if (path === "/api/erp/status") return configured();
        const domain = new URL(path, location.origin).searchParams.get(
          "domain",
        ) as keyof typeof counts;
        counts[domain]++;
        if (!fail) return page(domain);
        return domain === "products"
          ? denied(
              503,
              "Application authentication rejected",
              "erp_service_auth_rejected",
            )
          : domain === "customers"
            ? denied(403, "CRM permission missing", "crm_erp_read_denied")
            : denied(
                403,
                "ERP service user denied access",
                "erp_odata_access_denied",
              );
      }),
    );
    const view = await viewDashboard();
    await expect
      .element(view.getByRole("cell", { name: "products" }))
      .toBeVisible();
    fail = true;
    await view.getByRole("button", { name: "Refresh ERP data" }).click();
    await expect.element(view.getByText(/credential expiry/)).toBeVisible();
    await expect.element(view.getByRole("table")).not.toBeInTheDocument();
    const tick = interval.mock.calls.find(
      ([_, delay]) => delay === 60_000,
    )![0] as () => void;
    tick();
    expect(counts).toEqual({ products: 2, customers: 2, stock: 2 });
    await view.getByRole("button", { name: "Customers", exact: true }).click();
    await expect
      .element(view.getByText(/dataset read permission for your role/))
      .toBeVisible();
    await view
      .getByRole("button", { name: "On-hand stock", exact: true })
      .click();
    await expect.element(view.getByText(/mapped service user/)).toBeVisible();
    fail = false;
    await view.getByRole("button", { name: "Refresh ERP data" }).click();
    await expect
      .element(view.getByRole("cell", { name: "stock" }))
      .toBeVisible();
  });

  it("reads once per visible minute without overlapping requests, then stops on 401", async () => {
    let visible: DocumentVisibilityState = "hidden";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(
      () => visible,
    );
    const interval = vi.spyOn(window, "setInterval");
    let release: (() => void) | undefined;
    let expired = false;
    const counts = { products: 0, customers: 0, stock: 0 };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/erp/status") return configured();
        const domain = new URL(url, location.origin).searchParams.get(
          "domain",
        ) as keyof typeof counts;
        counts[domain]++;
        if (domain === "products" && counts.products === 1)
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        return expired && domain === "products"
          ? denied(401, "CRM sign-in required", "crm_auth_required")
          : page(domain);
      }),
    );
    const view = await viewDashboard();
    await expect
      .element(view.getByText(/refreshes every minute/i))
      .toBeVisible();
    expect(counts).toEqual({ products: 0, customers: 0, stock: 0 });
    visible = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await expect
      .poll(
        () =>
          view
            .getByRole("region", { name: /ERP dashboard/ })
            .element()
            .querySelectorAll("time").length,
      )
      .toBe(2);
    const timer = interval.mock.calls.find(([_, delay]) => delay === 60_000);
    expect(timer).toBeTruthy();
    const tick = timer![0] as () => void;
    tick();
    await expect.poll(() => counts.stock).toBe(2);
    expect(counts.products).toBe(1);
    release!();
    await expect
      .element(view.getByRole("cell", { name: "products" }))
      .toBeVisible();
    visible = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
    tick();
    expect(counts.products).toBe(1);
    expired = true;
    visible = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await expect
      .element(view.getByRole("button", { name: "Sign in to CRM" }))
      .toBeVisible();
    await expect.element(view.getByRole("table")).not.toBeInTheDocument();
    await expect
      .element(view.getByRole("alert"))
      .toHaveTextContent(
        "Your CRM session has expired. Sign in to CRM again. CRM sign-in required",
      );
    const before = { ...counts };
    document.dispatchEvent(new Event("visibilitychange"));
    expect(counts).toEqual(before);
  });
});
