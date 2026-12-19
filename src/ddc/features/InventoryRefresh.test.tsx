import { afterEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useErpCatalogDemand } from "./useErpCatalogDemand";
vi.mock("../featureFlags", () => ({ ERP_READ_ENABLED: true }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
function Probe() {
  const data = useErpCatalogDemand(true, ["ITEM1"]);
  return (
    <span>
      {data.status === "ready" ? data.byItem.get("ITEM1")?.stock : data.status}
    </span>
  );
}
it("refreshes visible inventory without a second sign-in and stops after unmount", async () => {
  const fetch = vi.fn(async () =>
    Response.json({
      readAt: "2026-12-19T02:00:00Z",
      rows: [{ itemNumber: "ITEM1", stock: "42" }],
    }),
  );
  vi.stubGlobal("fetch", fetch);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const page = await render(<Probe />);
  await vi.advanceTimersByTimeAsync(100);
  expect(fetch).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(30000);
  expect(fetch).toHaveBeenCalledTimes(2);
  await page.unmount();
  await vi.advanceTimersByTimeAsync(60000);
  expect(fetch).toHaveBeenCalledTimes(2);
});
