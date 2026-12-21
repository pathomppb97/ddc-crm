import { CoreAdminContext, testDataProvider, type AuthProvider } from "ra-core";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { DailyDesk } from "./DailyDesk";

async function mount(roleKey: string) {
  const auth: AuthProvider = {
    login: async () => {},
    logout: async () => {},
    checkAuth: async () => {},
    checkError: async () => {},
    canAccess: async () => true,
    getIdentity: async () => ({ id: 1000001, fullName: "Test", roleKey }),
  };
  return render(
    <MemoryRouter>
      <CoreAdminContext
        authProvider={auth}
        dataProvider={testDataProvider({
          getList: async () => ({ data: [], total: 0 }),
        })}
      >
        <DailyDesk
          today="2026-12-21"
          canRequest
          loading={false}
          errors={[]}
          entries={[
            {
              title: "Test customer",
              detail: "Review",
              status: "Open",
              due: "2026-12-21",
              url: "/action_items/14/show",
              id: "14",
              kind: "task",
              companyId: "73",
            },
          ]}
        />
      </CoreAdminContext>
    </MemoryRouter>,
  );
}

it("exposes sales, confirmation, review, handoff and follow-up actions together for Super Admin", async () => {
  const view = await mount("super_admin");
  for (const [name, href] of [
    ["New SO request", "/fulfillment?tab=requests&new=1"],
    ["My SO requests", "/fulfillment?tab=requests&queue=mine"],
    ["Confirm Actual", "/fulfillment?tab=requests&queue=awaiting"],
    ["Co-check SO", "/fulfillment?tab=requests&queue=cocheck"],
    ["Assign team work", "/calendar?view=unassigned"],
    ["Check in", "/field-visit?companyId=73"],
    ["Customer", "/companies/73/show"],
  ])
    await expect
      .element(view.getByRole("link", { name, exact: true }))
      .toHaveAttribute("href", href);
});

it("keeps the seller workspace unchanged when viewing an employee", async () => {
  const view = await mount("sales_rep");
  await expect
    .element(view.getByRole("link", { name: "New SO request" }))
    .toBeVisible();
  await expect
    .element(view.getByRole("navigation", { name: "Sales and team actions" }))
    .not.toBeInTheDocument();
});
