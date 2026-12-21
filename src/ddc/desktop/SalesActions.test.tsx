import { CoreAdminContext, testDataProvider } from "ra-core";
import { MemoryRouter } from "react-router";
import { describe, it, expect, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AdminAccountManagerFilter } from "@/components/atomic-crm/deals/DealList.stories";
import { PreviewContext } from "./preview";
import { SalesLink } from "./SalesLink";

describe("Desktop sales actions", () => {
  it("opens the selected deal in place from the card and from the explicit action", async () => {
    await page.viewport(1600, 900);
    const open = vi.fn();
    const view = await render(
      <PreviewContext.Provider value={open}>
        <AdminAccountManagerFilter />
      </PreviewContext.Provider>,
    );
    await view.getByText("Acme - Jane deal").click();
    expect(open).toHaveBeenCalledExactlyOnceWith("/deals/1/show");
    const action = view.container.querySelector<HTMLAnchorElement>(
      'a[href$="/deals/1/show"][aria-haspopup="dialog"]',
    );
    expect(action).toBeTruthy();
    action!.click();
    expect(open).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenLastCalledWith("/deals/1/show");
  });

  it("preserves form values without submitting while previewing related records", async () => {
    const open = vi.fn();
    const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const view = await render(
      <MemoryRouter initialEntries={["/quotations/create"]}>
        <CoreAdminContext dataProvider={testDataProvider()}>
          <PreviewContext.Provider value={open}>
            <form onSubmit={submit}>
              <input aria-label="Draft" />
              <SalesLink resource="companies" id={4} label="View customer" />
              <SalesLink resource="products" id="P 500" label="View product" />
              <SalesLink resource="contacts" id={null} label="View contact" />
            </form>
          </PreviewContext.Provider>
        </CoreAdminContext>
      </MemoryRouter>,
    );
    const draft = view.getByRole("textbox", { name: "Draft" });
    await draft.fill("Keep this draft");
    await view.getByRole("link", { name: "View customer" }).click();
    await view.getByRole("link", { name: "View product" }).click();
    expect(open.mock.calls).toEqual([
      ["/companies/4/show"],
      ["/products/P%20500/show"],
    ]);
    await expect
      .element(view.getByText("View contact"))
      .not.toBeInTheDocument();
    await expect.element(draft).toHaveValue("Keep this draft");
    expect(submit).not.toHaveBeenCalled();
  });
});
