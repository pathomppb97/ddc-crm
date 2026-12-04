import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import { groupsFor } from "../pages/pageDesign";
import { ErpAdminPage } from "./ErpAdminPage";

afterEach(() => vi.unstubAllGlobals());

function Home() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>CRM Home</button>;
}

describe("Suspended ERP integration", () => {
  it.each(["/erp-integration", "/erp-integration/?domain=stock"])(
    "replaces the bookmarked route %s with CRM home without requesting ERP",
    async (bookmark) => {
      const fetch = vi.fn();
      vi.stubGlobal("fetch", fetch);
      const view = await render(
        <MemoryRouter
          initialEntries={["/companies", bookmark]}
          initialIndex={1}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/companies" element={<p>CRM companies</p>} />
            <Route path={ErpAdminPage.path + "/*"} element={<ErpAdminPage />} />
          </Routes>
        </MemoryRouter>,
      );
      await view.getByRole("button", { name: "CRM Home" }).click();
      await expect.element(view.getByText("CRM companies")).toBeVisible();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("hides ERP designer controls and retains the other home dashboard slots", () => {
    expect(groupsFor("erp-integration")).toEqual([]);
    expect(groupsFor("erp_sales_orders")).toEqual([]);
    expect(groupsFor("dashboard")[0].rows.map((row) => row.id)).toEqual([
      "Sales KPIs",
      "Charts",
    ]);
    expect(groupsFor("companies").length).toBeGreaterThan(0);
  });
});
