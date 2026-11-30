import { describe, expect, it } from "vitest";
import machineData from "../data/machineModels.json";
import { generateAgricultureData } from "../demo/agricultureData";
import { machineModelAddition } from "../demo/machineModelData";

describe("Restored machine source records", () => {
  it("includes every exact source model key and its original variant evidence", () => {
    const seed = generateAgricultureData();
    expect(seed.machine_models).toHaveLength(
      machineData.summary.model_families,
    );
    expect(seed.manufacturers).toHaveLength(machineData.summary.brands);
    expect(machineData.summary.model_source_rows).toBe(171);
    const names = seed.machine_models.map((model) => String(model.model_name));
    expect(names.some((name) => name.includes("CH570"))).toBe(true);
    expect(names.some((name) => name.includes("Austoft 9900"))).toBe(true);
    for (const model of seed.machine_models) {
      expect(
        seed.manufacturers.some(
          (manufacturer) => manufacturer.id === model.manufacturer_id,
        ),
      ).toBe(true);
      expect(model.year_from).toBeNull();
      expect(model.year_to).toBeNull();
      expect(model.notes).toContain("not DDC fitment approval");
    }
    expect(seed.product_machine_applications).toEqual([]);
  });

  it("keeps complete and unique source links for every model evidence row", () => {
    const addition = machineModelAddition();
    expect(addition.tables.document_references).toHaveLength(171);
    expect(
      new Set(addition.tables.machine_models.map((model) => model.id)).size,
    ).toBe(machineData.summary.model_families);
    expect(
      new Set(addition.tables.document_references.map((row) => row.id)).size,
    ).toBe(171);
    for (const row of addition.tables.document_references) {
      expect(
        addition.tables.machine_models.some(
          (model) => model.id === row.entity_id,
        ),
      ).toBe(true);
      expect(row.notes).toMatch(/SHA-256: [a-f0-9]{64}/);
    }
    expect(machineData.sources).toHaveLength(20);
    expect(machineData.source_drift).toEqual([]);
  });
});
