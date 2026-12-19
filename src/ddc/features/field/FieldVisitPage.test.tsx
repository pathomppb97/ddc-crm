import {
  CoreAdminContext,
  testDataProvider,
  type AuthProvider,
  type DataProvider,
} from "ra-core";
import { afterEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-react";
import { FieldVisitPage } from "./FieldVisitPage";
import { visitDraftKey } from "./visitPersistence";

// The "save + open SO request" action only exists where #/fulfillment is routed.
vi.mock("../../providers/remoteWorkspace", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  remoteWorkspaceEnabled: true,
}));

const key = visitDraftKey(41);
const otherKey = visitDraftKey(42);
const legacy = "ddc_field_visit_draft_v1";
const oldDraft = JSON.stringify({ summary: "Unowned draft" });
const otherDraft = JSON.stringify({ summary: "Different employee" });

afterEach(() => {
  for (const item of [key, otherKey, legacy]) localStorage.removeItem(item);
});

function visit() {
  const company = { id: 24, name: "Example farm", sales_id: null };
  const access = vi.fn(
    async ({
      resource,
      action,
      record,
    }: {
      resource: string;
      action: string;
      record?: Record<string, unknown>;
    }) =>
      !(resource === "companies" && action === "update" && record?.id === 24),
  );
  const authProvider: AuthProvider = {
    login: async () => {},
    logout: async () => {},
    checkAuth: async () => {},
    checkError: async () => {},
    getIdentity: async () => ({ id: 41, fullName: "Sales rep" }),
    getPermissions: async () => [],
    canAccess: access,
  };
  let rejectFollowUp = true;
  const create = vi.fn(
    async (resource: string, { data }: { data: Record<string, unknown> }) => {
      if (resource === "action_items" && rejectFollowUp)
        throw new Error("Follow-up failed");
      return { data: { ...data, id: resource === "activities" ? 301 : 302 } };
    },
  );
  const update = vi.fn(async () => {
    throw new Error("Customer should not be edited");
  });
  const tx = Object.assign(testDataProvider(), { create, update });
  const commit = vi.fn();
  const provider = Object.assign(testDataProvider(), {
    async getList(resource: string) {
      const data = resource === "companies" ? [company] : [];
      return { data, total: data.length };
    },
    async runWorkspaceTransaction<T>(work: (tx: DataProvider) => Promise<T>) {
      const result = await work(tx);
      commit();
      return result;
    },
  });
  return {
    mount: () =>
      render(
        <CoreAdminContext authProvider={authProvider} dataProvider={provider}>
          <FieldVisitPage />
        </CoreAdminContext>,
      ),
    allowFollowUp: () => {
      rejectFollowUp = false;
    },
    create,
    update,
    commit,
  };
}

it("does not restore the shared legacy draft or another account's visit", async () => {
  localStorage.setItem(legacy, oldDraft);
  localStorage.setItem(otherKey, otherDraft);
  const screen = await visit().mount();
  await expect.element(screen.getByLabelText("Visit notes")).toHaveValue("");
  expect(localStorage.getItem(legacy)).toBe(oldDraft);
  expect(localStorage.getItem(otherKey)).toBe(otherDraft);
});

it("keeps a failed draft and saves a sales rep's GPS on the visit without modifying an unassigned customer", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      companyId: "24",
      summary: "Visit details",
      followUpDate: "2026-12-27",
      lat: 14.12,
      lng: 100.45,
      updateCustomerLocation: true,
    }),
  );
  const { mount, create, update, commit, allowFollowUp } = visit();
  const screen = await mount();
  await expect
    .element(screen.getByText(/GPS pin will be saved with the visit only/))
    .toBeVisible();
  const save = screen.getByRole("button", { name: "Save visit", exact: true });
  await save.click();
  await expect.element(screen.getByText("Follow-up failed")).toBeVisible();
  await expect
    .element(screen.getByLabelText("Visit notes"))
    .toHaveValue("Visit details");
  expect(localStorage.getItem(key)).toContain("Visit details");
  expect(update).not.toHaveBeenCalled();
  expect(commit).not.toHaveBeenCalled();
  expect(create).toHaveBeenCalledWith("activities", {
    data: expect.objectContaining({
      company_id: 24,
      sales_id: 41,
      checkin_lat: 14.12,
      checkin_lng: 100.45,
    }),
  });
  expect(create).toHaveBeenCalledWith("action_items", {
    data: expect.objectContaining({
      activity_id: 301,
      company_id: 24,
      sales_id: 41,
      due_date: "2026-12-27",
    }),
  });
  allowFollowUp();
  await save.click();
  await vi.waitFor(() => expect(commit).toHaveBeenCalledTimes(1));
  expect(update).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBeNull();
});

it("saves the visit, then opens a new SO request for the same customer", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      companyId: "24",
      summary: "Wants a quote",
      followUpDate: "2026-12-27",
    }),
  );
  const { mount, create, commit, allowFollowUp } = visit();
  allowFollowUp();
  const screen = await mount();
  await expect
    .element(screen.getByLabelText("Visit notes"))
    .toHaveValue("Wants a quote");
  await screen
    .getByRole("button", { name: "Save + open SO request", exact: true })
    .click();
  await vi.waitFor(() => expect(commit).toHaveBeenCalledTimes(1));
  expect(create).toHaveBeenCalledWith("activities", {
    data: expect.objectContaining({ company_id: 24 }),
  });
  await vi.waitFor(() =>
    expect(window.location.hash).toBe(
      "#/fulfillment?tab=requests&new=1&company=24",
    ),
  );
  window.location.hash = "";
});
