import type { DataProvider } from "ra-core";

type WorkspaceProvider = DataProvider & {
  runWorkspaceTransaction?: <T>(
    work: (tx: DataProvider) => Promise<T>,
  ) => Promise<T>;
};

export async function saveWorkspaceChanges<T>(
  provider: WorkspaceProvider | null,
  work: (tx: DataProvider) => Promise<T>,
  requireTransaction = import.meta.env.VITE_REMOTE_WORKSPACE === "true",
): Promise<T> {
  // The useDataProvider proxy synthesizes a function for every property.
  // Check the actual provider from DataProviderContext instead.
  if (typeof provider?.runWorkspaceTransaction === "function") {
    return provider.runWorkspaceTransaction(work);
  }
  if (!provider || requireTransaction) {
    throw new Error(
      "ไม่สามารถเริ่มบันทึกข้อมูล กรุณาโหลดหน้าใหม่ / Unable to start the workspace transaction. Reload the page.",
    );
  }
  return work(provider);
}
