import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { DashboardSourceTag, BillingNotice } from "./DashboardSourceTag";

const thai = (th: string) => th;
const english = (_th: string, en: string) => en;

describe("Dashboard freshness label", () => {
  it("marks exported files as reference with a Thai Buddhist-year date", async () => {
    const view = await render(
      <DashboardSourceTag kind="snapshot" asOf="2026-11-26" t={thai} />,
    );
    await expect
      .element(view.getByTestId("dashboard-source-tag"))
      .toHaveTextContent("ไฟล์ย้อนหลัง (อ้างอิง) · ข้อมูล ณ 26 พ.ย. 2569");
  });

  it("labels live CRM data without inventing a capture time", async () => {
    const view = await render(<DashboardSourceTag kind="crm" t={english} />);
    await expect
      .element(view.getByTestId("dashboard-source-tag"))
      .toHaveTextContent("Current CRM data");
    await expect
      .element(view.getByText("as of", { exact: false }))
      .not.toBeInTheDocument();
  });
});

it("offers retry on failed reads and explains missing customer links separately", async () => {
  const retry = vi.fn();
  const notice = (status: "live" | "unavailable" | "unlinked") => (
    <BillingNotice
      t={english}
      billing={{ status, fetchedAt: null }}
      onRetry={retry}
    />
  );
  const view = await render(notice("unavailable"));
  expect(view.container.querySelector('[role="alert"]')?.textContent).toContain(
    "D365 invoices and credit notes could not be read",
  );
  await view.getByRole("button", { name: "Retry" }).click();
  expect(retry).toHaveBeenCalledOnce();
  await view.rerender(notice("unlinked"));
  expect(
    view.container.querySelector('[role="status"]')?.textContent,
  ).toContain("No D365 customers");
  await view.rerender(notice("live"));
  await expect.element(view.getByRole("button")).not.toBeInTheDocument();
});

it("names the D365 figures that could not be read", async () => {
  const live = { status: "live" as const, fetchedAt: null };
  const down = { status: "unavailable" as const, fetchedAt: null };
  const view = await render(
    <BillingNotice
      t={english}
      billing={live}
      openOrders={down}
      onRetry={vi.fn()}
    />,
  );
  await expect
    .element(view.getByText(/Open order totals are unavailable/))
    .toBeVisible();
  await view.rerender(
    <BillingNotice
      t={english}
      billing={down}
      openOrders={down}
      onRetry={vi.fn()}
    />,
  );
  await expect
    .element(view.getByText(/Billing and open sales orders are unavailable/))
    .toBeVisible();
});
