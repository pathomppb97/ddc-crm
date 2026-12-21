import { CoreAdminContext, testDataProvider, type AuthProvider } from "ra-core";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ActionItemDialog, ActionItemsDialog } from "./ActionItems";
const row = {
  id: 71,
  description: "Review purchase plan",
  due_date: "2026-10-09",
  status: "open",
  company_id: 4,
};
async function mount(list: boolean, edit: boolean) {
  const auth: AuthProvider = {
    login: async () => {},
    logout: async () => {},
    checkAuth: async () => {},
    checkError: async () => {},
    canAccess: async ({ action }) => action !== "edit" || edit,
  };
  const getList = vi.fn(async (name: string) =>
    name === "companies"
      ? { data: [{ id: 4, name: "Example farm" }], total: 1 }
      : {
          data: [
            row,
            { ...row, id: 72, due_date: null, description: "Undated" },
          ],
          total: 2,
        },
  );
  const provider = Object.assign(testDataProvider(), {
    getList,
    getOne: async () => ({ data: row }),
  });
  const close = vi.fn();
  const view = await render(
    <MemoryRouter>
      <CoreAdminContext authProvider={auth} dataProvider={provider}>
        {list ? (
          <ActionItemsDialog
            filter={{
              "status@in": "(open,in_progress)",
              "due_date@lt": "2026-10-10",
            }}
            onClose={close}
          />
        ) : (
          <ActionItemDialog id={71} onClose={close} />
        )}
      </CoreAdminContext>
    </MemoryRouter>,
  );
  return { view, close };
}
describe("Follow-up previews", () => {
  it("opens an overdue task in the same dialog and returns to the filtered results", async () => {
    const { view } = await mount(true, true);
    const task = view.getByRole("button", { name: /Review purchase plan/ });
    await expect.element(task).toBeVisible();
    await expect.element(view.getByText("Undated")).not.toBeInTheDocument();
    await task.click();
    await expect
      .element(view.getByRole("link", { name: "Edit task and status" }))
      .toHaveAttribute("href", "/action_items/71");
    await expect
      .element(view.getByRole("link", { name: "Open customer" }))
      .toHaveAttribute("href", "/companies/4/show");
    await expect.element(view.getByText("Example farm")).toBeVisible();
    await view.getByRole("button", { name: "Back to tasks" }).click();
    await expect.element(task).toBeVisible();
  });
  it("hides edit for a read-only user", async () => {
    const { view, close } = await mount(false, false);
    await expect
      .element(view.getByRole("link", { name: "Full page" }))
      .toHaveAttribute("data-no-preview");
    await expect
      .element(view.getByRole("link", { name: "Edit task and status" }))
      .not.toBeInTheDocument();
    await view.getByRole("button", { name: "Close" }).click();
    expect(close).toHaveBeenCalledOnce();
  });
});
