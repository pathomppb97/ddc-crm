import { CoreAdminContext } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { thaiCatalog } from "../i18n/i18nProvider";
import { RequestStepper } from "./RequestStepper";
import { requestStepStates } from "./requestSteps";

describe("requestStepStates", () => {
  it("marks earlier steps done, the current one amber, later ones todo", () => {
    expect(requestStepStates("cocheck")).toEqual([
      "done",
      "done",
      "current",
      "todo",
    ]);
    expect(requestStepStates("requested")[0]).toBe("current");
    expect(requestStepStates("done")).toEqual(Array(4).fill("done"));
  });
});

describe("RequestStepper", () => {
  it("renders four labelled steps with the current one announced", async () => {
    const screen = await render(
      <CoreAdminContext
        i18nProvider={polyglotI18nProvider(() => thaiCatalog, "th")}
      >
        <RequestStepper current="actual" notes={{ actual: "คุณอยู่ที่นี่" }} />
      </CoreAdminContext>,
    );
    const items = screen.container.querySelectorAll("li");
    expect(items).toHaveLength(4);
    expect(items[1].getAttribute("aria-current")).toBe("step");
    expect(items[1].textContent).toContain("ยืนยัน Actual");
    expect(items[1].textContent).toContain("คุณอยู่ที่นี่");
    expect(items[3].dataset.state).toBe("todo");
  });
});
