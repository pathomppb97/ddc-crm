import {
  CoreAdminContext,
  ResourceContextProvider,
  type AuthProvider,
} from "ra-core";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest/dataProvider";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";
import { thaiCatalog } from "../../i18n/i18nProvider";
import { ServiceCaseList } from "./ServiceCaseList";
import { ReportIssueButton } from "./ServiceCaseSo";

const cases = [
  {
    id: 1,
    case_no: "SC-001",
    company_id: 1,
    subject: "ใบมีดแตก",
    status: "open",
    priority: "high",
    received_date: "2026-12-01",
    due_date: "2026-12-02",
    custom_fields: { so_number: "SSO2690045" },
  },
  {
    id: 2,
    case_no: "SC-002",
    company_id: 1,
    subject: "ส่งของไม่ครบ",
    status: "investigating",
    priority: "medium",
    received_date: "2026-12-03",
  },
  {
    id: 3,
    case_no: "SC-003",
    company_id: 1,
    subject: "เรื่องเก่าที่ปิดไป",
    status: "closed",
    priority: "low",
    received_date: "2026-11-01",
  },
];

const authProvider = (allowCreate: boolean): AuthProvider => ({
  login: async () => undefined,
  logout: async () => undefined,
  checkAuth: async () => undefined,
  checkError: async () => undefined,
  getPermissions: async () => undefined,
  canAccess: async ({ action }) => action !== "create" || allowCreate,
});

function harness(children: ReactNode, allowCreate = true) {
  const provider = createDataProvider({
    db: structuredClone({
      companies: [{ id: 1, name: "ลูกค้าทดสอบ" }],
      service_cases: cases,
    }) as unknown as Db,
    silent: true,
    latency: 0,
  });
  return render(
    <CoreAdminContext
      dataProvider={provider}
      authProvider={authProvider(allowCreate)}
      i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
    >
      {children}
    </CoreAdminContext>,
  );
}

describe("ReportIssueButton", () => {
  it("links to a new case prefilled with the SO and customer", async () => {
    const screen = await harness(
      <ReportIssueButton so="sso2690045" companyId={7} />,
    );
    // Shared Button renders the router link with role="button".
    const link = screen.getByRole("button", { name: "แจ้งปัญหา SSO2690045" });
    await expect.element(link).toBeVisible();
    const href = decodeURIComponent(link.element().getAttribute("href") ?? "");
    expect(href).toContain("/service_cases/create?source=");
    expect(href).toContain('"so_number":"SSO2690045"');
    expect(href).toContain('"company_id":7');
  });

  it("is hidden for users who cannot create cases", async () => {
    const screen = await harness(
      <>
        <ReportIssueButton so="SSO2690045" companyId={7} />
        <p>loaded</p>
      </>,
      false,
    );
    await expect.element(screen.getByText("loaded")).toBeVisible();
    // Give the permission query time to settle before asserting absence.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByText("แจ้งปัญหา").elements()).toHaveLength(0);
  });
});

describe("ServiceCaseList", () => {
  it("filters by status tab and shows the SO and overdue flag", async () => {
    const screen = await harness(
      <ResourceContextProvider value="service_cases">
        <ServiceCaseList />
      </ResourceContextProvider>,
    );
    await expect.element(screen.getByText("ใบมีดแตก")).toBeVisible();
    await expect.element(screen.getByText("SO SSO2690045")).toBeVisible();
    await expect.element(screen.getByText("เกินกำหนดตอบ")).toBeVisible();
    await expect.element(screen.getByText("เรื่องเก่าที่ปิดไป")).toBeVisible();

    await screen.getByRole("tab", { name: /กำลังดำเนินการ/ }).click();
    await expect.element(screen.getByText("ส่งของไม่ครบ")).toBeVisible();
    await expect
      .poll(() => screen.getByText("ใบมีดแตก").elements().length)
      .toBe(0);
    await expect
      .element(screen.getByRole("tab", { name: /กำลังดำเนินการ/ }))
      .toHaveAttribute("aria-selected", "true");
  });
});
