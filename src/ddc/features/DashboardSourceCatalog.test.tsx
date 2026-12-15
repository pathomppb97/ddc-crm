import { CoreAdminContext } from "ra-core";
import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { salesEvidenceCatalog } from "../domain/salesEvidence";
import { DashboardSourceCatalog } from "./DashboardSourceCatalog";

it("opens the packaged sources, filters real CSV links and displays the recorded inventory gap", async () => {
  const screen = await render(
    <CoreAdminContext>
      <DashboardSourceCatalog catalog={salesEvidenceCatalog} />
    </CoreAdminContext>,
  );
  await screen
    .getByText(/Source files, 2027 plans|แหล่งข้อมูล แผนปี 2027/)
    .click();
  await screen.getByText(/Source files in CRM|ไฟล์อ้างอิงใน CRM/).click();
  await screen.getByRole("searchbox").fill("open_so_agri");
  const link = screen.getByRole("link", {
    name: /open_so_agri_unified_clean.csv/,
  });
  await expect.element(link).toBeVisible();
  await expect
    .element(link)
    .toHaveAttribute(
      "href",
      "/agriculture-2027/sources/Analysis_Package/cleaned_data/open_so_agri_unified_clean.csv",
    );
  await expect
    .element(screen.getByText(/47 (CSV data rows|แถวข้อมูล CSV)/))
    .toBeVisible();
  await screen.getByText(/Documented data gaps|ทะเบียนข้อมูลที่ยังขาด/).click();
  await expect
    .element(screen.getByRole("heading", { name: /GAP-05/ }))
    .toBeVisible();
});
