import { CoreAdminContext, testDataProvider } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { NewRequestForm } from "./NewRequestForm";

afterEach(() => {
  vi.unstubAllGlobals();
  return page.viewport(1280, 800);
});

const rows: Record<string, object[]> = {
  companies: [{ id: 42, name: "Farm Co" }],
  products: [
    { id: 1, part_number: "1DD05011", name: "Base cutter blade", uom: "pcs" },
    { id: 2, part_number: "2AB100", name: "Knife", uom: "set" },
  ],
};

async function form(props: { company?: string | null; item?: string | null }) {
  const done = vi.fn(async () => undefined);
  const view = await render(
    <CoreAdminContext
      dataProvider={testDataProvider({
        getList: async (resource: string) => ({
          data: (rows[resource] ?? []) as never[],
          total: rows[resource]?.length ?? 0,
        }),
      })}
    >
      <NewRequestForm
        company={props.company ?? null}
        item={props.item}
        done={done}
        cancel={vi.fn()}
      />
    </CoreAdminContext>,
  );
  return { view, done };
}

describe("New SO request form", () => {
  it("prefills customer and catalog item from a deep link", async () => {
    const { view } = await form({ company: "42", item: "1DD05011" });
    await expect
      .element(view.getByLabelText("Customer", { exact: true }))
      .toHaveValue("42");
    await expect
      .element(view.getByLabelText("Customer", { exact: true }))
      .toBeDisabled();
    await expect
      .element(view.getByLabelText("Description 1"))
      .toHaveValue("Base cutter blade");
    await expect.element(view.getByLabelText("Unit 1")).toHaveValue("pcs");
  });

  it("searches products, validates qty inline, removes lines and posts the requested date", async () => {
    const posts: { data: Record<string, unknown> }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_path: string, init: RequestInit) => {
        posts.push(JSON.parse(String(init.body)));
        return Response.json({ saved: true });
      }),
    );
    const { view, done } = await form({ company: "42" });
    await expect
      .element(view.getByLabelText("Customer", { exact: true }))
      .toHaveValue("42");
    await view.getByRole("combobox", { name: "Item 1" }).fill("knife");
    await view.getByRole("option", { name: /2AB100/ }).click();
    await expect
      .element(view.getByLabelText("Description 1"))
      .toHaveValue("Knife");
    await expect.element(view.getByLabelText("Unit 1")).toHaveValue("set");
    await view.getByLabelText("Season").fill("2027");
    await view.getByLabelText("Forecast 1").fill("1.5");
    await view
      .getByLabelText("Note / requested delivery address")
      .fill("Gate 2");
    const send = view.getByRole("button", { name: "Send to Sales Admin" });
    await send.click();
    await expect
      .element(view.getByText("Qty must be a whole number above 0"))
      .toBeVisible();
    expect(posts).toHaveLength(0);

    await view.getByRole("button", { name: "Add line" }).click();
    expect(view.getByTestId("line-card").elements()).toHaveLength(2);
    await view.getByRole("button", { name: "Remove line 2" }).click();
    expect(view.getByTestId("line-card").elements()).toHaveLength(1);
    await expect
      .element(view.getByRole("button", { name: "Remove line 1" }))
      .not.toBeInTheDocument();

    await view.getByLabelText("Forecast 1").fill("12");
    await view.getByLabelText("Customer requested date").fill("2099-01-15");
    await send.click();
    await expect.poll(() => done.mock.calls.length).toBe(1);
    expect(posts).toHaveLength(1);
    expect(posts[0].data).toMatchObject({
      companyId: "42",
      customer: "Farm Co",
      season: "2027",
      item: "2AB100",
      description: "Knife",
      unit: "set",
      qty: 12,
      delivery: "Gate 2",
      requestedDate: "2099-01-15",
    });
  });

  it("keeps a manual item code and uses 44px actions in a sticky mobile bar", async () => {
    await page.viewport(390, 844);
    const { view } = await form({});
    const item = view.getByRole("combobox", { name: "Item 1" });
    await item.fill("NEW-CODE");
    await expect
      .element(view.getByText("Manual code (not in catalog)"))
      .toBeVisible();
    await expect.element(item).toHaveValue("NEW-CODE");
    for (const name of ["Send to Sales Admin", "Cancel", "Add line"]) {
      const box = view
        .getByRole("button", { name })
        .element()
        .getBoundingClientRect();
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    const bar = view.getByTestId("action-bar").element();
    expect(getComputedStyle(bar).position).toBe("sticky");
  });
});

describe("New SO request layout", () => {
  it("goes back via the header and shows the helper with the line count", async () => {
    const cancel = vi.fn();
    const view = await render(
      <CoreAdminContext
        dataProvider={testDataProvider({
          getList: async () => ({ data: [], total: 0 }),
        })}
      >
        <NewRequestForm company={null} done={vi.fn()} cancel={cancel} />
      </CoreAdminContext>,
    );
    await expect
      .element(view.getByText(/Sales Admin confirms the Actual next · 1 lines/))
      .toBeVisible();
    await view.getByRole("button", { name: "Back" }).click();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
