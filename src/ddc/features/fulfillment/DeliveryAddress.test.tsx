import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CoreAdminContext } from "ra-core";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { DeliveryAddress } from "./DeliveryAddress";

vi.mock("./client", async (original) => ({
  ...(await original()),
  fulfillmentRequest: async () => ({
    rows: [
      {
        so: "SSO-1",
        delivery_name: "Mill gate",
        delivery_address: "1 Road Khon Kaen",
      },
      { so: "SSO-2", delivery_name: "Name only", delivery_address: null },
    ],
  }),
}));

const view = (so: string) =>
  render(
    <CoreAdminContext>
      <QueryClientProvider client={new QueryClient()}>
        <DeliveryAddress so={so} />
      </QueryClientProvider>
    </CoreAdminContext>,
  );

it("shows where D365 ships the order", async () => {
  const screen = await view("sso-1");
  await expect
    .element(screen.getByText("Mill gate · 1 Road Khon Kaen"))
    .toBeVisible();
});

it("shows a dash when D365 has no street, never another address", async () => {
  const screen = await view("SSO-2");
  await expect.element(screen.getByText("—")).toBeVisible();
  await expect.element(screen.getByText("Name only")).not.toBeInTheDocument();
});
