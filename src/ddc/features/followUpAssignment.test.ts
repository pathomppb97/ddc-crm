import { testDataProvider, type DataProvider } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import {
  assignFollowUp,
  canOwnFollowUp,
  FollowUpChanged,
  referenceRole,
  unassignedFollowUps,
  type Employee,
  type FollowUp,
} from "./followUpAssignment";

const manager = {
  id: 1000003,
  role_key: "sales_manager",
  username: "manager",
  disabled: false,
};
const seller = {
  id: 1000004,
  role_key: "sales_rep",
  username: "seller",
  disabled: false,
};
const disabled = { ...seller, id: 1000005, disabled: true };
const reader = { ...seller, id: 1000006, role_key: "read_only" };
const task = {
  id: 30001,
  description: "[AG27-A1] Test",
  sales_id: 3,
  status: "open",
};
const staff = [manager, seller, disabled, reader];

function fixture(current: FollowUp = task, directory: Employee[] = staff) {
  const update = vi.fn(
    async (_resource: string, { data }: { data: Partial<FollowUp> }) => ({
      data: { ...current, ...data },
    }),
  );
  const tx = Object.assign(testDataProvider(), {
    getOne: async () => ({ data: current }),
    getList: async () => ({ data: directory, total: directory.length }),
    update,
  });
  const refreshWorkspace = vi.fn(async () => "current");
  const provider = Object.assign(testDataProvider(), {
    refreshWorkspace,
    runWorkspaceTransaction: async <T>(
      work: (tx: DataProvider) => Promise<T>,
    ) => work(tx),
  });
  return { provider, update, refreshWorkspace };
}

describe("Follow-up ownership", () => {
  it("keeps missing, old and disabled owners separate from current staff and completed work", () => {
    const tasks: FollowUp[] = [
      task,
      { ...task, id: 2, sales_id: null },
      { ...task, id: 3, sales_id: 0 },
      { ...task, id: 4, sales_id: disabled.id, status: "in_progress" },
      { ...task, id: 5, sales_id: String(seller.id) },
      { ...task, id: 6, status: "completed" },
      { ...task, id: 7, status: "cancelled" },
    ];
    expect(unassignedFollowUps(tasks, staff).map((row) => row.id)).toEqual([
      task.id,
      2,
      3,
      4,
    ]);
  });
  it("only uses exact plan prefixes and never selects an employee from the reference role", () => {
    expect(referenceRole(task.description)).toBe("Sales Admin & ERP Mgr");
    expect(referenceRole("[AG27-C1] Example")).toBe("Key Account Mgr (NE)");
    expect(referenceRole("[GAP-01] Example")).toBe("Sales Ops");
    expect(referenceRole("Customer [AG27-A1]")).toBeNull();
    expect(referenceRole("[AG27-A100]")).toBeNull();
  });
  it("requires all-scope updates to assign and an active employee able to work on the task", async () => {
    expect(canOwnFollowUp(manager, true)).toBe(true);
    expect(canOwnFollowUp(seller, true)).toBe(false);
    for (const row of [reader, disabled, { ...manager, id: 3 }])
      expect(canOwnFollowUp(row)).toBe(false);
    const { provider, update } = fixture();
    await expect(
      assignFollowUp(provider, seller.id, task, seller),
    ).rejects.toBeInstanceOf(FollowUpChanged);
    await expect(
      assignFollowUp(provider, manager.id, task, reader),
    ).rejects.toBeInstanceOf(FollowUpChanged);
    expect(update).not.toHaveBeenCalled();
  });
  it("updates a single owner and checks the revision before committing", async () => {
    const { provider, update, refreshWorkspace } = fixture();
    await assignFollowUp(provider, manager.id, task, seller);
    expect(refreshWorkspace).toHaveBeenCalledWith(false, true);
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith("action_items", {
      id: task.id,
      data: { sales_id: seller.id },
      previousData: task,
    });
  });
  it("leaves changed tasks, stale directories and pending revisions untouched", async () => {
    for (const current of [
      { ...task, status: "completed" },
      { ...task, sales_id: manager.id },
      { ...task, description: "Changed" },
    ]) {
      const { provider, update } = fixture(current);
      await expect(
        assignFollowUp(provider, manager.id, task, seller),
      ).rejects.toBeInstanceOf(FollowUpChanged);
      expect(update).not.toHaveBeenCalled();
    }
    const stale = fixture(task, [manager, { ...seller, disabled: true }]);
    await expect(
      assignFollowUp(stale.provider, manager.id, task, seller),
    ).rejects.toBeInstanceOf(FollowUpChanged);
    expect(stale.update).not.toHaveBeenCalled();
    const pending = fixture();
    pending.refreshWorkspace.mockResolvedValue("pending");
    await expect(
      assignFollowUp(pending.provider, manager.id, task, seller),
    ).rejects.toBeInstanceOf(FollowUpChanged);
    expect(pending.update).not.toHaveBeenCalled();
  });
});
