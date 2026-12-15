import type { DataProvider } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import { visitDraftKey } from "./visitPersistence";
import { saveWorkspaceChanges as saveVisitChanges } from "../../providers/workspaceTransaction";

describe("Visit persistence", () => {
  it("separates account drafts without adopting the former shared key", () => {
    expect(visitDraftKey(7)).toBe(visitDraftKey("7"));
    expect(visitDraftKey(7)).not.toBe(visitDraftKey(8));
    expect(visitDraftKey("a:b")).not.toBe(visitDraftKey("a%3Ab"));
    expect(visitDraftKey(7)).not.toBe("ddc_field_visit_draft_v1");
  });
  it("uses the isolated transaction provider and returns only after commit", async () => {
    const tx = {} as DataProvider;
    const steps: string[] = [];
    const provider = Object.assign({} as DataProvider, {
      async runWorkspaceTransaction<T>(work: (tx: DataProvider) => Promise<T>) {
        const result = await work(tx);
        steps.push("commit");
        return result;
      },
    });
    const result = await saveVisitChanges(
      provider,
      async (draft) => {
        expect(draft).toBe(tx);
        steps.push("create");
        return { companyId: 3, activityId: 11 };
      },
      true,
    );
    steps.push("complete");
    expect(result).toEqual({ companyId: 3, activityId: 11 });
    expect(steps).toEqual(["create", "commit", "complete"]);
  });
  it("does not retry individual writes after a child mutation or commit fails", async () => {
    const tx = {} as DataProvider;
    const commit = vi.fn(() => {
      throw new Error("commit failed");
    });
    const provider = Object.assign({} as DataProvider, {
      async runWorkspaceTransaction<T>(work: (tx: DataProvider) => Promise<T>) {
        const result = await work(tx);
        commit();
        return result;
      },
    });
    const childFailure = vi.fn(async () => {
      throw new Error("follow-up failed");
    });
    await expect(
      saveVisitChanges(provider, childFailure, true),
    ).rejects.toThrow("follow-up failed");
    expect(childFailure).toHaveBeenCalledTimes(1);
    expect(commit).not.toHaveBeenCalled();
    const work = vi.fn(async () => 1);
    await expect(saveVisitChanges(provider, work, true)).rejects.toThrow(
      "commit failed",
    );
    expect(work).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("permits direct writes only for local providers and propagates their errors", async () => {
    const provider = {} as DataProvider;
    const work = vi.fn(async () => {
      throw new Error("participant failed");
    });
    await expect(saveVisitChanges(provider, work, true)).rejects.toThrow(
      "transaction",
    );
    expect(work).not.toHaveBeenCalled();
    await expect(saveVisitChanges(provider, work, false)).rejects.toThrow(
      "participant failed",
    );
    expect(work).toHaveBeenCalledTimes(1);
  });
});
