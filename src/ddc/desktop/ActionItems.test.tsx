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
async function mount(list: boolean, edit: boolean, all = false) {
  const records = [
    row,
    { ...row, id: 72, due_date: null, description: "Undated", sales_id: 91 },
    ...(all
      ? [
          {
            ...row,
            id: 73,
            description:
              "[GAP-02] ปิดช่องว่างข้อมูล: Missing prices\nแนวทางแก้ไข: Export SO with prices",
            due_date: "2001-01-05",
          },
        ]
      : []),
  ];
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
      : name === "sales"
        ? { data: [{ id: 91, first_name: "Mali" }], total: 1 }
        : name === "action_items"
          ? { data: records, total: records.length }
          : { data: [], total: 0 },
  );
  const update = vi.fn(
    async (_name: string, args: { id: number; data: typeof row }) => {
      const index = records.findIndex((record) => record.id === args.id);
      records[index] = { ...records[index], ...args.data };
      return { data: records[index] };
    },
  );
  const provider = Object.assign(testDataProvider(), {
    getList,
    update,
    getMany: async () => ({ data: [{ id: 4, name: "Example farm" }] }),
    getOne: async (_name: string, { id }: { id: number }) => ({
      data: records.find((record) => Number(id) === record.id),
    }),
  });
  const close = vi.fn();
  const view = await render(
    <MemoryRouter>
      <CoreAdminContext authProvider={auth} dataProvider={provider}>
        {list ? (
          <ActionItemsDialog
            filter={{
              "status@in": "(open,in_progress)",
              ...(!all ? { "due_date@lt": "2026-10-10" } : {}),
            }}
            onClose={close}
          />
        ) : (
          <ActionItemDialog id={71} onClose={close} />
        )}
      </CoreAdminContext>
    </MemoryRouter>,
  );
  return { view, close, update };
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
  it("searches inside instructions, separates the next step, and preserves the filter on return", async () => {
    const { view } = await mount(true, true, true);
    await view.getByRole("button", { name: /Unassigned 2/ }).click();
    await expect.element(view.getByText("Undated")).not.toBeInTheDocument();
    const search = view.getByRole("searchbox");
    await search.fill("export so");
    const task = view.getByRole("button", { name: /Missing prices/ });
    await expect.element(task).toBeVisible();
    await expect
      .element(view.getByText("Review purchase plan"))
      .not.toBeInTheDocument();
    await task.click();
    await expect
      .element(view.getByRole("heading", { name: "Next step" }))
      .toBeVisible();
    await expect.element(view.getByText("Export SO with prices")).toBeVisible();
    await view.getByRole("button", { name: "Back to tasks" }).click();
    await expect.element(search).toHaveValue("export so");
    await expect
      .element(view.getByRole("button", { name: /Unassigned 1/ }))
      .toHaveAttribute("aria-pressed", "true");
    await search.fill("zzzzzz");
    await view.getByRole("button", { name: "Clear filters" }).click();
    await expect.element(view.getByText("Undated")).toBeVisible();
    await view
      .getByRole("button", { name: /Overdue/ })
      .first()
      .click();
    await expect.element(view.getByText("Undated")).not.toBeInTheDocument();
    await expect.element(task).toBeVisible();
  });
  it("guards unsaved task edits and saves in place", async () => {
    const { view, close, update } = await mount(false, true);
    const edit = view.getByRole("link", { name: "Edit task and status" });
    const cancel = view.getByRole("button", { name: "Cancel", exact: true });
    const description = view.getByRole("textbox", { name: /Description/ });
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValue(true);
    try {
      await edit.click();
      await description.fill("Unsaved title");
      await cancel.click();
      await expect.element(description).toHaveValue("Unsaved title");
      await cancel.click();
      await expect.element(edit).toBeVisible();
      expect(confirm).toHaveBeenCalledTimes(2);
      expect(update).not.toHaveBeenCalled();
      await edit.click();
      await expect.element(description).toHaveValue("Review purchase plan");
      await description.fill("Revised plan");
      await view.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .element(view.getByRole("heading", { name: "Revised plan" }))
        .toBeVisible();
      expect(update).toHaveBeenCalledOnce();
      expect(close).not.toHaveBeenCalled();
    } finally {
      confirm.mockRestore();
    }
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
