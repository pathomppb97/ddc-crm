import { CoreAdminContext, ResourceContextProvider } from "ra-core";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest/dataProvider";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";
import { thaiCatalog } from "../../i18n/i18nProvider";
import { DdcContactList } from "./DdcContactList";

const db = {
  companies: [{ id: 1, name: "ไร่อ้อยทดสอบ" }],
  contacts: [
    {
      id: 1,
      first_name: "สมชาย",
      last_name: "ใจดี",
      title: "ผู้จัดการไร่",
      department: "จัดซื้อ",
      is_primary: true,
      company_id: 1,
      status: "hot",
      line_id: "somchai01",
      phone_jsonb: [{ number: "081-234-5678", type: "Mobile" }],
      email_jsonb: [],
      last_seen: "2026-11-24T03:00:00Z",
      first_seen: "2026-01-01T00:00:00Z",
      tags: [],
    },
  ],
};

describe("DdcContactList", () => {
  it("shows tap-to-call, LINE and Thai labels without pipeline status", async () => {
    const provider = createDataProvider({
      db: structuredClone(db) as unknown as Db,
      silent: true,
      latency: 0,
    });
    const screen = await render(
      <CoreAdminContext
        dataProvider={provider}
        i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
      >
        <ResourceContextProvider value="contacts">
          <DdcContactList />
        </ResourceContextProvider>
      </CoreAdminContext>,
    );
    await expect.element(screen.getByText("สมชาย ใจดี")).toBeVisible();
    await expect.element(screen.getByText("ผู้ติดต่อหลัก")).toBeVisible();
    await expect
      .element(screen.getByText("ผู้จัดการไร่ · จัดซื้อ"))
      .toBeVisible();
    const call = screen.getByRole("button", {
      name: "โทร 081-234-5678 (มือถือ)",
    });
    await expect.element(call).toHaveAttribute("href", "tel:0812345678");
    await expect
      .element(screen.getByRole("button", { name: /LINE somchai01/ }))
      .toHaveAttribute("href", "https://line.me/R/ti/p/~somchai01");
    // Thai date with the Buddhist year.
    await expect.element(screen.getByText(/24 พ\.ย\. 2569/)).toBeVisible();
    await expect.element(screen.getByText("ไร่อ้อยทดสอบ")).toBeVisible();
    expect(screen.getByText(/hot|cold|warm/i).elements()).toHaveLength(0);
  });
});
