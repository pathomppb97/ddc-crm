import { generateAgricultureData } from "@/ddc/demo/agricultureData";
import { machineModelAddition } from "@/ddc/demo/machineModelData";
import { importCustomerSegmentation } from "@/ddc/demo/customerSegmentationData";
import type { WorkspaceDb } from "@/ddc/providers/remoteWorkspace";

/**
 * Assemble the complete initial Agriculture 2027 workspace dataset
 * (129 survey accounts, 52 ERP accounts, 47 SKUs, 62 machine models,
 * 171 document references, and 2026 customer segmentation).
 */
export function buildInitialAgricultureDb(): WorkspaceDb {
  const db = generateAgricultureData() as unknown as WorkspaceDb;
  const addition = machineModelAddition();
  for (const [resource, rows] of Object.entries(addition.tables)) {
    const existing = db[resource] ?? [];
    const seen = new Set(existing.map((row) => String(row.id)));
    db[resource] = [
      ...existing,
      ...structuredClone(rows.filter((row) => !seen.has(String(row.id)))),
    ];
  }
  db.companies = importCustomerSegmentation(
    db.companies ?? [],
    db.master_options ?? [],
  ) as WorkspaceDb["companies"];
  return db;
}
