import {
  CoreAdminContext as AdminContext,
  Form,
  RecordContextProvider,
  testDataProvider,
} from "ra-core";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import { vi, describe, it, expect } from "vitest";
import {
  PartImagesForm,
  PartImagesPanel,
  partMedia,
  PartThumbnail,
  readPartImage,
  MAX_PART_IMAGE_BYTES,
} from "./PartImages";
import { PartCatalogPage } from "./field/PartCatalogPage";

vi.mock("./catalogMedia", () => ({
  catalogMedia(sku: unknown) {
    if (sku !== "TEST-CAD" && sku !== "TEST-ILLUSTRATION") return;
    const canvas = document.createElement("canvas");
    canvas.height = canvas.width = 16;
    return {
      sku,
      kind: sku.slice(5).toLowerCase(),
      src: canvas.toDataURL(),
      name: "Render " + sku,
      source:
        sku === "TEST-ILLUSTRATION"
          ? "C:\\internal\\design.dwg"
          : "Original " + sku,
    };
  },
}));

async function sampleImage(name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#176e8a";
  context.fillRect(0, 0, 16, 16);
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((value) => resolve(value!), "image/png"),
  );
  return new File([blob], name, { type: "image/png" });
}

describe("Part images", () => {
  it("uses only the matched render while preserving attachments and unmatched products", () => {
    const photo = {
      id: "p",
      name: "user.png",
      src: "/api/media/media/parts/p.png",
    };
    const cad = {
      id: "c",
      name: "cad.png",
      src: "/api/media/media/parts/c.png",
    };
    const fields = {
      photo_images: [photo],
      cad_images: [cad],
      owner: "existing",
    };
    const before = structuredClone(fields);
    expect(
      partMedia("TEST-ILLUSTRATION", fields).map((image) => image.id),
    ).toEqual(["catalog-TEST-ILLUSTRATION"]);
    expect(partMedia("TEST-CAD", fields).map((image) => image.id)).toEqual([
      "catalog-TEST-CAD",
    ]);
    expect(partMedia("TEST-CAD-X", fields).map((image) => image.id)).toEqual([
      "p",
      "c",
    ]);
    expect(
      partMedia("TEST-CAD-X", {
        photo_images: [{ ...photo, src: "https://example.invalid/guess.png" }],
      }),
    ).toEqual([]);
    expect(fields).toEqual(before);
  });

  it("filters the catalog by exact media availability and opens a sourced zoom", async () => {
    const products = [
      { id: 1, part_number: "TEST-CAD", name: "Matched product" },
      { id: 2, part_number: "TEST-CAD-X", name: "Unmatched product" },
      { id: 3, part_number: "TEST-ILLUSTRATION", name: "Illustrated product" },
    ];
    const provider = Object.assign(testDataProvider(), {
      async getList(resource: string) {
        const data = resource === "products" ? products : [];
        return { data, total: data.length };
      },
    });
    const screen = await render(
      <AdminContext dataProvider={provider}>
        <PartCatalogPage />
      </AdminContext>,
    );
    const filter = screen.getByRole("combobox", { name: "Product images" });
    const zoom = screen.getByRole("button", { name: "Enlarge image TEST-CAD" });
    const placeholder = screen.getByText("Awaiting image", { exact: true });
    await expect.element(zoom).toBeVisible();
    await expect.element(placeholder).toBeVisible();
    await filter.selectOptions("illustration");
    await expect
      .element(screen.getByText("3D render · DRAFT", { exact: true }))
      .toBeVisible();
    await expect.element(zoom).not.toBeInTheDocument();
    await filter.selectOptions("cad");
    await expect.element(zoom).toBeVisible();
    await expect
      .element(screen.getByText("3D render · DRAFT", { exact: true }))
      .not.toBeInTheDocument();
    await filter.selectOptions("available");
    await expect.element(placeholder).not.toBeInTheDocument();
    await zoom.click();
    const dialog = screen.getByRole("dialog");
    await expect.element(dialog).toBeVisible();
    await expect.element(dialog.getByText(/Original TEST-CAD/)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    await filter.selectOptions("missing");
    await expect.element(zoom).not.toBeInTheDocument();
    await expect.element(placeholder).toBeVisible();
    await screen.getByRole("button", { name: "Clear filters" }).click();
    await expect.element(zoom).toBeVisible();
  });

  it("keeps draft renders separate from photo and CAD readiness and hides source paths", async () => {
    const screen = await render(
      <AdminContext>
        <RecordContextProvider
          value={{ id: 1, part_number: "TEST-ILLUSTRATION" }}
        >
          <PartImagesPanel />
        </RecordContextProvider>
      </AdminContext>,
    );
    await expect.element(screen.getByText("No photos yet")).toBeVisible();
    await expect.element(screen.getByText("No 3D images yet")).toBeVisible();
    await expect
      .element(screen.getByText("DDC Agriculture CRM · TEST-ILLUSTRATION"))
      .toBeVisible();
    await expect.element(screen.getByText(/internal/)).not.toBeInTheDocument();
  });

  it("uses the render despite a broken upload and keeps visits read-only while zooming", async () => {
    const submit = vi.fn();
    const images = partMedia("TEST-CAD", {
      photo_images: [
        { id: "p", name: "bad.png", src: "data:image/png;base64,YQ==" },
      ],
    });
    const screen = await render(
      <AdminContext>
        <Form onSubmit={submit}>
          <PartThumbnail
            variant="visit"
            images={images}
            partNumber="TEST-CAD"
          />
        </Form>
      </AdminContext>,
    );
    await expect
      .element(screen.getByText("STEP", { exact: true }))
      .toBeVisible();
    await screen
      .getByRole("button", { name: "Enlarge image TEST-CAD" })
      .click();
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(submit).not.toHaveBeenCalled();
  });

  it("saves both categories with the original bytes and preserves other custom fields", async () => {
    const save = vi.fn();
    const screen = await render(
      <AdminContext>
        <Form
          defaultValues={{
            part_number: "TEST-CAD",
            custom_fields: { source: "existing evidence" },
          }}
          onSubmit={save}
        >
          <PartImagesForm />
          <button type="submit">Save test part</button>
        </Form>
      </AdminContext>,
    );
    const photo = await sampleImage("part-photo.png");
    const cad = await sampleImage("part-cad.png");
    await userEvent.upload(screen.getByLabelText("Part photos"), photo);
    await expect.element(screen.getByAltText("part-photo.png")).toBeVisible();
    await userEvent.upload(screen.getByLabelText("3D images from CAD"), cad);
    await expect.element(screen.getByAltText("part-cad.png")).toBeVisible();
    await screen.getByRole("button", { name: "Save test part" }).click();
    await expect.poll(() => save.mock.calls.length).toBe(1);
    const saved = save.mock.calls[0][0];
    expect(saved.custom_fields.source).toBe("existing evidence");
    expect(saved.custom_fields.photo_images).toHaveLength(1);
    expect(saved.custom_fields.cad_images).toHaveLength(1);
    expect(JSON.stringify(saved.custom_fields)).not.toContain("TEST-CAD");
    expect(saved.custom_fields.photo_images[0].src).toBe(
      (await readPartImage(photo)).src,
    );
    expect(saved.custom_fields.cad_images[0].src).toBe(
      (await readPartImage(cad)).src,
    );
    await screen.unmount();
    const restored = await render(
      <AdminContext>
        <RecordContextProvider
          value={{ id: 1, ...JSON.parse(JSON.stringify(saved)) }}
        >
          <PartImagesPanel />
        </RecordContextProvider>
      </AdminContext>,
    );
    await expect
      .element(restored.getByAltText("part-photo.png"))
      .not.toBeInTheDocument();
    await expect
      .element(restored.getByAltText("part-cad.png"))
      .not.toBeInTheDocument();
    await expect
      .element(restored.getByAltText("Render TEST-CAD"))
      .toBeVisible();
    await restored.getByRole("button", { name: "Render TEST-CAD" }).click();
    await expect.element(restored.getByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(restored.getByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves saved media and revision metadata unchanged when editing a matched part", async () => {
    const save = vi.fn();
    const record = {
      id: 42,
      part_number: "TEST-ILLUSTRATION",
      current_revision: "A",
      custom_fields: {
        import: { row: 6, approved: true },
        photo_images: [await readPartImage(await sampleImage("saved.png"))],
        cad_images: [],
      },
    };
    const before = structuredClone(record);
    const screen = await render(
      <AdminContext>
        <RecordContextProvider value={record}>
          <Form onSubmit={save}>
            <PartImagesForm />
            <button type="submit">Save changes</button>
          </Form>
        </RecordContextProvider>
      </AdminContext>,
    );
    await expect.element(screen.getByAltText("saved.png")).toBeVisible();
    await expect
      .element(screen.getByAltText("Render TEST-ILLUSTRATION"))
      .not.toBeInTheDocument();
    await screen.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => save.mock.calls.length).toBe(1);
    expect(save.mock.calls[0][0]).toEqual(before);
  });

  it("rejects oversized files and invalid image bytes", async () => {
    await expect(
      readPartImage(
        new File([new Uint8Array(MAX_PART_IMAGE_BYTES + 1)], "large.png", {
          type: "image/png",
        }),
      ),
    ).rejects.toThrow("1 MB");
    await expect(
      readPartImage(new File(["invalid"], "broken.png", { type: "image/png" })),
    ).rejects.toThrow();
    await expect(
      readPartImage(
        new File(["<svg/>"], "unsafe.svg", { type: "image/svg+xml" }),
      ),
    ).rejects.toThrow("JPG");
  });
});
