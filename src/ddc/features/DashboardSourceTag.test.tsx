import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { DashboardSourceTag } from "./DashboardSourceTag";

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
