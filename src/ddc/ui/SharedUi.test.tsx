import type { ReactNode } from "react";
import { CoreAdminContext } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Download } from "lucide-react";
import { thaiCatalog } from "../i18n/i18nProvider";
import { EnvironmentBadge } from "./EnvironmentBadge";
import { FilterBar } from "./FilterBar";
import { KpiTile } from "./KpiTile";
import { PageHeader } from "./PageHeader";
import { ResponsiveList } from "./ResponsiveList";
import { EmptyState, ErrorState, NoAccess } from "./StateViews";
import { StatusBadge } from "./StatusBadge";

const thai = (node: ReactNode) =>
  render(
    <CoreAdminContext
      i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
    >
      {node}
    </CoreAdminContext>,
  );

const hidden = (root: HTMLElement, selector: string) => {
  const element = root.querySelector(selector);
  return !element || element.getClientRects().length === 0;
};

afterEach(() => {
  void page.viewport(1280, 800);
});

describe("PageHeader", () => {
  it("shows title, count, Thai freshness, one primary action and the overflow menu", async () => {
    const onExport = vi.fn();
    const view = await thai(
      <PageHeader
        title="ลูกค้า"
        count={1234}
        freshness={{ at: "2026-12-19T03:19:00Z", source: "CRM" }}
        primary={<button type="button">เพิ่ม</button>}
        overflow={[
          {
            key: "export",
            label: "ส่งออก Excel",
            icon: Download,
            onSelect: onExport,
          },
        ]}
      />,
    );
    await expect
      .element(view.getByRole("heading", { level: 1 }))
      .toHaveTextContent("ลูกค้า1,234");
    await expect
      .element(view.getByText("ข้อมูล ณ 19 ธ.ค. 2569 10:19 น. · แหล่ง CRM"))
      .toBeVisible();
    await view.getByRole("button", { name: "เมนูเพิ่มเติม" }).click();
    await page.getByRole("menuitem", { name: "ส่งออก Excel" }).click();
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("leaves out the overflow button when there is nothing to put in it", async () => {
    const view = await thai(<PageHeader title="ศูนย์งาน" />);
    await expect
      .element(view.getByRole("button", { name: "เมนูเพิ่มเติม" }))
      .not.toBeInTheDocument();
  });
});

describe("FilterBar", () => {
  it("debounces trimmed search text and toggles one status chip", async () => {
    const onSearch = vi.fn();
    const onChip = vi.fn();
    const view = await thai(
      <FilterBar
        search={{
          value: "",
          onChange: onSearch,
          placeholder: "ค้นหาในรายการ",
          delay: 10,
        }}
        chips={{
          label: "สถานะ",
          value: "open",
          onChange: onChip,
          options: [
            { id: "open", label: "เปิด" },
            { id: "done", label: "เสร็จ" },
          ],
        }}
      />,
    );
    await view
      .getByRole("searchbox", { name: "ค้นหาในรายการ" })
      .fill(" ใบมีด ");
    await expect.poll(() => onSearch.mock.calls.at(-1)?.[0]).toBe("ใบมีด");
    await expect
      .element(view.getByRole("button", { name: "เปิด" }))
      .toHaveAttribute("aria-pressed", "true");
    await view.getByRole("button", { name: "เสร็จ" }).click();
    await view.getByRole("button", { name: "ทั้งหมด" }).click();
    expect(onChip.mock.calls).toEqual([["done"], [null]]);
  });
});

type Row = { id: number; name: string; qty: number | null };
const rows: Row[] = [
  { id: 1, name: "ใบมีด A", qty: 12 },
  { id: 2, name: "ใบมีด B", qty: null },
];
const list = (
  <ResponsiveList<Row>
    label="สินค้า"
    rows={rows}
    rowKey={(r) => r.id}
    rowHref={(r) => `/products/${r.id}/show`}
    columns={[
      { key: "name", header: "ชื่อ", render: (r) => r.name },
      {
        key: "qty",
        header: "จำนวน",
        align: "end",
        render: (r) => String(r.qty),
        isEmpty: (r) => r.qty == null,
      },
    ]}
  />
);

describe("ResponsiveList", () => {
  it("renders a table from 768px", async () => {
    const view = await thai(list);
    const table = view.getByRole("table", { name: "สินค้า" });
    await expect.element(table).toBeVisible();
    await expect
      .element(table.getByRole("columnheader", { name: "จำนวน" }))
      .toBeVisible();
    expect(hidden(view.container, "ul.ddc-record-cards")).toBe(true);
  });

  it("renders cards at 390px from the same columns, skipping empty values", async () => {
    await page.viewport(390, 800);
    const view = await thai(list);
    const cards = view.getByRole("list", { name: "สินค้า" });
    await expect.element(cards).toBeVisible();
    await expect
      .element(cards.getByRole("link", { name: "ใบมีด A" }))
      .toHaveAttribute("href", "#/products/1/show");
    expect(cards.getByText("จำนวน").elements()).toHaveLength(1);
    expect(hidden(view.container, "table")).toBe(true);
  });
});

describe("status, KPI and state views", () => {
  it("pairs every status with an icon and names the D365 environment", async () => {
    const view = await thai(
      <>
        <StatusBadge tone="success" label="ออก SO แล้ว" />
        <EnvironmentBadge production={false} />
        <EnvironmentBadge production />
      </>,
    );
    const issued = view.getByText("ออก SO แล้ว");
    await expect.element(issued).toBeVisible();
    expect(issued.element().parentElement?.querySelector("svg")).not.toBeNull();
    await expect.element(view.getByText("D365 TEST")).toBeVisible();
    await expect
      .element(view.getByText("D365 PROD · อ่านอย่างเดียว"))
      .toBeVisible();
  });

  it("links a KPI to its filtered list and offers retry on errors", async () => {
    const retry = vi.fn();
    const view = await thai(
      <>
        <KpiTile
          label="รอยืนยัน"
          value={1200}
          unit="คำขอ"
          to="/fulfillment?status=pending_actual"
        />
        <EmptyState title="ยังไม่มีงานติดตาม" description="หน้านี้ใช้…" />
        <ErrorState onRetry={retry} />
        <NoAccess />
      </>,
    );
    await expect
      .element(view.getByRole("link", { name: /รอยืนยัน\s*1,200\s*คำขอ/ }))
      .toHaveAttribute("href", "#/fulfillment?status=pending_actual");
    await expect.element(view.getByText("ยังไม่มีงานติดตาม")).toBeVisible();
    await expect.element(view.getByText("ไม่มีสิทธิ์เข้าถึง")).toBeVisible();
    await view.getByRole("button", { name: "ลองอีกครั้ง" }).click();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
