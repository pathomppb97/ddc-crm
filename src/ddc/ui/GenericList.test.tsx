import {
  CoreAdminContext,
  ResourceContextProvider,
  type DataProvider,
  type GetListParams,
} from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { thaiCatalog } from "../i18n/i18nProvider";
import type { ResourceDef } from "../resources/schema";
import { makeGenericList } from "./GenericList";

const def: ResourceDef = {
  name: "test_rows",
  label: {
    one: { th: "งานทดสอบ", en: "Test row" },
    many: { th: "งานทดสอบ", en: "Test rows" },
  },
  recordRepresentation: "description",
  searchFields: ["description"],
  fields: [
    {
      source: "description",
      type: "text",
      list: true,
      label: { th: "รายละเอียด", en: "Description" },
    },
    {
      source: "status",
      type: "select",
      list: true,
      filter: true,
      label: { th: "สถานะ", en: "Status" },
      choices: [
        { id: "open", label: { th: "เปิด", en: "Open" } },
        { id: "done", label: { th: "เสร็จ", en: "Done" } },
      ],
    },
    {
      source: "due_date",
      type: "date",
      list: true,
      label: { th: "กำหนดเสร็จ", en: "Due date" },
    },
  ],
};

const rows = [
  { id: 1, description: "โทรหาลูกค้า", status: "open", due_date: "2026-12-20" },
  { id: 2, description: "ส่งตัวอย่าง", status: "done", due_date: null },
];

function setup(data = rows) {
  const getList = vi.fn(async (_resource: string, params: GetListParams) => {
    const status = params.filter?.status;
    const shown = status ? data.filter((r) => r.status === status) : data;
    return { data: shown, total: shown.length };
  });
  const dataProvider = { getList } as unknown as DataProvider;
  const List = makeGenericList(def);
  return {
    getList,
    view: render(
      <CoreAdminContext
        dataProvider={dataProvider}
        i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
      >
        <ResourceContextProvider value="test_rows">
          <List />
        </ResourceContextProvider>
      </CoreAdminContext>,
    ),
  };
}

afterEach(() => {
  // The list keeps its filters in the hash route; start every test clean.
  window.location.hash = "";
  void page.viewport(1280, 800);
});

describe("generic resource list", () => {
  it("has one header with count, freshness and a single export inside the overflow menu", async () => {
    const view = await setup().view;
    await expect
      .element(view.getByRole("heading", { level: 1 }))
      .toHaveTextContent("งานทดสอบ2");
    await expect
      .element(view.getByText(/ข้อมูล ณ .+ · แหล่ง CRM/))
      .toBeVisible();
    await expect
      .element(view.getByRole("button", { name: /ส่งออก/ }))
      .not.toBeInTheDocument();
    await view.getByRole("button", { name: "เมนูเพิ่มเติม" }).click();
    const items = page.getByRole("menuitem");
    await expect.element(items.first()).toHaveTextContent("ส่งออก Excel");
    expect(items.elements()).toHaveLength(1);
  });

  it("filters by status chips through the list filters", async () => {
    const { view, getList } = setup();
    const screen = await view;
    await screen.getByRole("button", { name: "เสร็จ" }).click();
    await expect
      .poll(() => getList.mock.calls.at(-1)?.[1].filter)
      .toEqual({ status: "done" });
    await expect
      .element(screen.getByRole("button", { name: "เสร็จ" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(screen.getByRole("heading", { level: 1 }))
      .toHaveTextContent("งานทดสอบ1");
  });

  it("explains the page purpose when there are no records", async () => {
    const view = await setup([]).view;
    await expect.element(view.getByText("ยังไม่มีงานทดสอบ")).toBeVisible();
    await expect
      .element(view.getByText(/หน้านี้รวบรวมรายการงานทดสอบไว้ที่เดียว/))
      .toBeVisible();
  });

  it("keeps the toolbar on one row and shows cards at 390px", async () => {
    await page.viewport(390, 800);
    const view = await setup().view;
    const create = view.getByRole("button", { name: /^เพิ่ม/ });
    const more = view.getByRole("button", { name: "เมนูเพิ่มเติม" });
    await expect.element(create).toBeVisible();
    const a = create.element().getBoundingClientRect();
    const b = more.element().getBoundingClientRect();
    const middle = (r: DOMRect) => r.top + r.height / 2;
    expect(Math.abs(middle(a) - middle(b))).toBeLessThan(2);
    expect(a.right).toBeLessThanOrEqual(b.left);
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    const cards = view.getByRole("list", { name: "งานทดสอบ" });
    await expect.element(cards).toBeVisible();
    await expect
      .element(cards.getByRole("link", { name: "โทรหาลูกค้า" }))
      .toBeVisible();
  });
});
