import { CoreAdminContext, testDataProvider } from "ra-core";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ViewAs } from "./ViewAs";
import { switchView, viewUrl } from "../providers/viewAs";

vi.mock(import("../providers/viewAs"), async (original) => ({
  ...(await original()),
  switchView: vi.fn(),
}));

async function mount(roleKey: string) {
  await page.viewport(1440, 900);
  const staff = [
    {
      id: 1000001,
      username: "Manager01",
      disabled: false,
      role_key: "sales_manager",
    },
    {
      id: 1000002,
      username: "Inactive",
      disabled: true,
      role_key: "sales_rep",
    },
    {
      id: 1000003,
      username: "Admin",
      disabled: false,
      role_key: "super_admin",
    },
  ];
  return render(
    <MemoryRouter>
      <CoreAdminContext
        dataProvider={testDataProvider({
          getList: async () => ({
            data: staff as never[],
            total: staff.length,
          }),
        })}
      >
        <ViewAs roleKey={roleKey} />
      </CoreAdminContext>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

it("restricts the switcher to Super Admin", async () => {
  const view = await mount("system_admin");
  await expect.element(view.getByRole("button")).not.toBeInTheDocument();
});

it("compares an enabled employee on the current page or opens an unassigned role home", async () => {
  const view = await mount("super_admin");
  await view.getByRole("button", { name: "View as" }).click();
  await expect.element(page.getByText("Manager01")).toBeVisible();
  await expect.element(page.getByText("Inactive")).not.toBeInTheDocument();
  await expect
    .element(page.getByText("Admin", { exact: true }))
    .not.toBeInTheDocument();
  await page.getByRole("checkbox").click();
  await page.getByText("Manager01").click();
  expect(switchView).toHaveBeenCalledWith("user:1000001", true);
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "By role" }).click();
  await page.getByRole("searchbox").fill("Sales Engineer");
  await page.getByText("sales_engineer", { exact: true }).click();
  expect(switchView).toHaveBeenCalledWith("role:sales_engineer", false);
});

it("scopes API and media paths to one target and preserves query parameters", () => {
  expect(viewUrl("/api/crm/fulfillment?after=2", "user:1000003")).toBe(
    "/api/view-as/user:1000003/crm/fulfillment?after=2",
  );
  expect(viewUrl("/api/media/media/a.pdf", "role:finance")).toBe(
    "/api/view-as/role:finance/media/media/a.pdf",
  );
  expect(() => viewUrl("/api/../crm", "role:finance")).toThrow();
  expect(() => viewUrl("https://example.org/", "role:finance")).toThrow();
});
