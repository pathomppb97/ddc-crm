import { describe, expect, it } from "vitest";
import { openLocalWorkspace } from "./localWorkspace";
import { generateAgricultureData } from "../demo/agricultureData";
import { agriculture } from "../agriculture/data";
import {
  machineModelAddition,
  machineModelSummary,
} from "../demo/machineModelData";
import {
  customerSegmentationVersion,
  importCustomerSegmentation,
} from "../demo/customerSegmentationData";

describe("Local Agriculture workspace persistence", () => {
  it("imports the customer directory into legacy snapshots once while preserving edits and IDs", async () => {
    const name = `ddc-customer-directory-${crypto.randomUUID()}`;
    const seed = generateAgricultureData();
    const previous = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    const before = (await previous.getOne("companies", { id: 1040 })).data;
    const survey = (await previous.getOne("companies", { id: 1 })).data;
    await previous.update("companies", {
      id: survey.id,
      data: { phone_number: "Saved QA contact phone", customer_group_id: 70 },
      previousData: survey,
    });
    const openUpgraded = () =>
      openLocalWorkspace(
        seed,
        agriculture.source_version,
        name,
        machineModelAddition(),
        undefined,
        {
          version: customerSegmentationVersion,
          apply: importCustomerSegmentation,
        },
      );
    const upgraded = await openUpgraded();
    const updated = (await upgraded.getOne("companies", { id: before.id }))
      .data;
    expect(updated.customer_code).toBe("DDC5803021");
    expect(updated.name).toBe("บริษัท พาวเวอร์ทีม โปรดักส์ชั่น จำกัด");
    expect(updated.customer_group_id).toBe(68);
    const preserved = (await upgraded.getOne("companies", { id: survey.id }))
      .data;
    expect(preserved.phone_number).toBe("Saved QA contact phone");
    expect(preserved.customer_group_id).toBe(70);
    const listParams = {
      filter: { customer_group_id: 67 },
      pagination: { page: 1, perPage: 200 },
      sort: { field: "name", order: "ASC" as const },
    };
    const mills = await upgraded.getList("companies", listParams);
    expect(mills.data.length).toBeGreaterThan(40);
    await upgraded.update("companies", {
      id: updated.id,
      previousData: updated,
      data: { name: "Saved company name" },
    });
    const reopened = await openUpgraded();
    expect(
      (await reopened.getOne("companies", { id: updated.id })).data.name,
    ).toBe("Saved company name");
    expect((await reopened.getList("companies", listParams)).data).toEqual(
      mills.data,
    );
  });

  it("adds missing machine records to a legacy snapshot without resetting edits, then stays idempotent", async () => {
    const name = `ddc-machine-upgrade-${crypto.randomUUID()}`;
    const seed = generateAgricultureData();
    const legacy = structuredClone(seed);
    legacy.machine_models = [];
    legacy.manufacturers = [];
    legacy.document_references = legacy.document_references.filter(
      (row) => row.entity_type !== "machine_models",
    );
    const old = await openLocalWorkspace(
      legacy,
      agriculture.source_version,
      name,
    );
    const original = (await old.getOne("products", { id: 10001 })).data;
    const images = [
      {
        id: "existing-photo",
        name: "saved-part.png",
        src: "data:image/png;base64,aGVsbG8=",
      },
    ];
    await old.update("products", {
      id: original.id,
      previousData: original,
      data: {
        description: "User edit before machine recovery",
        custom_fields: { ...original.custom_fields, photo_images: images },
      },
    });
    const upgraded = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
      machineModelAddition(),
    );
    const models = (
      await upgraded.getList("machine_models", {
        pagination: { page: 1, perPage: 200 },
        sort: { field: "id", order: "ASC" },
        filter: {},
      })
    ).data;
    expect(models).toHaveLength(machineModelSummary.model_families);
    const restoredPart = (await upgraded.getOne("products", { id: 10001 }))
      .data;
    expect(restoredPart.description).toBe("User edit before machine recovery");
    expect(restoredPart.custom_fields.photo_images).toEqual(images);
    expect(
      (
        await upgraded.getList("companies", {
          pagination: { page: 1, perPage: 1000 },
          sort: { field: "id", order: "ASC" },
          filter: {},
        })
      ).data,
    ).toHaveLength(177);
    await upgraded.update("machine_models", {
      id: models[0].id,
      previousData: models[0],
      data: { notes: "User model note" },
    });
    const again = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
      machineModelAddition(),
    );
    expect(
      (await again.getOne("machine_models", { id: models[0].id })).data.notes,
    ).toBe("User model note");
    await again.delete("machine_models", {
      id: models[1].id,
      previousData: models[1],
    });
    const final = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
      machineModelAddition(),
    );
    expect(
      (
        await final.getList("machine_models", {
          pagination: { page: 1, perPage: 200 },
          sort: { field: "id", order: "ASC" },
          filter: {},
        })
      ).data,
    ).toHaveLength(machineModelSummary.model_families - 1);
  });

  it("persists a product image and customer edit across provider restart", async () => {
    const name = `ddc-local-test-${crypto.randomUUID()}`;
    const seed = generateAgricultureData();
    const provider = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    const customer = (await provider.getOne("companies", { id: 1 })).data;
    await provider.update("companies", {
      id: 1,
      previousData: customer,
      data: { name: "Persistence test customer" },
    });
    const product = (await provider.getOne("products", { id: 10001 })).data;
    const photo = {
      id: "test-photo",
      name: "part.png",
      src: "data:image/png;base64,aGVsbG8=",
      added_at: "2026-11-26T00:00:00.000Z",
    };
    await provider.update("products", {
      id: product.id,
      previousData: product,
      data: {
        custom_fields: { ...product.custom_fields, photo_images: [photo] },
      },
    });
    const restored = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    expect((await restored.getOne("companies", { id: 1 })).data.name).toBe(
      "Persistence test customer",
    );
    expect(
      (await restored.getOne("products", { id: product.id })).data.custom_fields
        .photo_images,
    ).toEqual([photo]);
    expect(
      (
        await restored.getList("audit_log", {
          pagination: { page: 1, perPage: 100 },
          sort: { field: "id", order: "ASC" },
          filter: {},
        })
      ).data.length,
    ).toBeGreaterThanOrEqual(2);
    expect(seed.companies[0].name).not.toBe("Persistence test customer");
  });

  it("rejects stale-tab writes and preserves data when the source version changes", async () => {
    const name = `ddc-conflict-test-${crypto.randomUUID()}`;
    const seed = generateAgricultureData();
    const first = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    const stale = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    await first.update("products", {
      id: 10001,
      previousData: { id: 10001 },
      data: { description: "Saved by first tab" },
    });
    await expect(
      stale.update("products", {
        id: 10001,
        previousData: { id: 10001 },
        data: { description: "Stale overwrite" },
      }),
    ).rejects.toThrow("Another CRM tab");
    expect(
      (await stale.getOne("products", { id: 10001 })).data.description,
    ).not.toBe("Stale overwrite");
    await expect(
      openLocalWorkspace(seed, "different-source-version", name),
    ).rejects.toThrow("saved data has been preserved");
    const restored = await openLocalWorkspace(
      seed,
      agriculture.source_version,
      name,
    );
    expect(
      (await restored.getOne("products", { id: 10001 })).data.description,
    ).toBe("Saved by first tab");
  });
});
