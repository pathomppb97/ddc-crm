import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import Papa from "papaparse";

const root = process.argv[2] ?? "C:/Users/peace/Desktop/Agriculture";
const catalog = JSON.parse(
  fs.readFileSync(
    path.join(
      root,
      "agriculture-sales-timeline/data/machine-library/catalog.json",
    ),
    "utf8",
  ),
);
const sha = (value) => crypto.createHash("sha256").update(value).digest("hex");
const key = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
const id = (namespace, value) =>
  namespace + Number.parseInt(sha(value).slice(0, 10), 16);
const sources = catalog.sources.map((source) => ({
  ...source,
  kind: catalog.records.find((record) => record.source === source.id)?.kind,
}));
for (const file of [
  "model_master.csv",
  "models_database.csv",
  "machine_variants_thailand.csv",
])
  sources.push({
    file,
    id: `root-${sha(file).slice(0, 10)}`,
    dataset: "root",
    kind: "model",
  });
const records = [];
const manifest = [];
const drift = [];
for (const source of sources) {
  const bytes = fs.readFileSync(path.join(root, source.file));
  const hash = sha(bytes);
  if (source.sha256 && hash !== source.sha256)
    drift.push({
      file: source.file,
      catalog_sha256: source.sha256,
      current_sha256: hash,
    });
  const text = bytes.toString("utf8").replace(/^\uFEFF/, "");
  const parsed = source.file.endsWith(".md")
    ? { data: [{ Document: text }], errors: [] }
    : Papa.parse(text, { header: true, skipEmptyLines: "greedy" });
  assert.equal(parsed.errors.length, 0, `Invalid source CSV ${source.file}`);
  const file = `agriculture-machines/sources/${source.file}`;
  const target = path.resolve("public", file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target))
    assert.equal(
      sha(fs.readFileSync(target)),
      hash,
      `Changed snapshot ${source.file}`,
    );
  else fs.writeFileSync(target, bytes);
  manifest.push({
    file: source.file,
    sha256: hash,
    rows: parsed.data.length,
    kind: source.kind,
    url: `/${file.split("/").map(encodeURIComponent).join("/")}`,
  });
  parsed.data.forEach((raw, index) =>
    records.push({
      source: source.file,
      source_row: index + (source.file.endsWith(".md") ? 1 : 2),
      kind: source.kind,
      raw,
    }),
  );
}
const aliases = new Map();
for (const record of records.filter((record) => record.kind === "brand")) {
  for (const name of [record.raw.Brand, record.raw.Canonical_Brand].filter(
    Boolean,
  )) {
    const prior = aliases.get(key(name));
    assert.ok(
      !prior || prior === record.raw.Canonical_Brand,
      `Conflicting brand alias: ${name}`,
    );
    aliases.set(key(name), record.raw.Canonical_Brand);
  }
}
const families = new Map();
for (const record of records.filter((record) => record.kind === "model")) {
  const originalBrand = record.raw.Canonical_Brand || record.raw.Brand || "";
  const brand = aliases.get(key(originalBrand)) || originalBrand;
  const model =
    record.raw.Canonical_Model ||
    record.raw.Machine_Model ||
    record.raw.Model ||
    record.raw.Model_Name ||
    "";
  assert.ok(
    brand && model,
    `Missing model identity: ${record.source}:${record.source_row}`,
  );
  const familyKey = `${key(brand)}\n${key(model)}`;
  if (!families.has(familyKey))
    families.set(familyKey, { brand, model, records: [] });
  families.get(familyKey).records.push(record);
}
const manufacturers = [
  ...new Set([...families.values()].map((family) => family.brand)),
]
  .sort()
  .map((brand) => ({
    id: id(600000000000, key(brand)),
    name: brand,
    country: null,
    is_active: true,
  }));
const models = [...families.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([familyKey, family]) => {
    const series = [
      ...new Set(
        family.records.map((record) => record.raw.Series).filter(Boolean),
      ),
    ];
    const references = family.records.map((record) => {
      const source = manifest.find((source) => source.file === record.source);
      return {
        ...record,
        source_sha256: source.sha256,
        source_url: source.url,
      };
    });
    return {
      id: id(700000000000, familyKey),
      manufacturer_id: manufacturers.find(
        (manufacturer) => manufacturer.name === family.brand,
      ).id,
      equipment_type_id: null,
      model_name: `${family.brand} · ${family.model}`,
      series: series.length === 1 ? series[0] : null,
      year_from: null,
      year_to: null,
      notes: `Source model reference, not DDC fitment approval. Original variants, specifications, UNKNOWN values and conflicting source claims are retained below. Enabled in CRM does not mean currently produced.\n${JSON.stringify(references, null, 2)}`,
      is_active: true,
    };
  });
assert.equal(new Set(models.map((model) => model.id)).size, models.length);
assert.equal(
  new Set(manufacturers.map((manufacturer) => manufacturer.id)).size,
  manufacturers.length,
);
const documents = [];
for (const [familyKey, family] of [...families.entries()].sort(([a], [b]) =>
  a.localeCompare(b),
)) {
  for (const record of family.records) {
    const source = manifest.find((source) => source.file === record.source);
    documents.push({
      id: id(1800000000000, `${record.source}\n${record.source_row}`),
      entity_type: "machine_models",
      entity_id: id(700000000000, familyKey),
      document_type_id: null,
      title: `${family.brand} ${family.model} · ${record.source} · row ${record.source_row}`,
      reference_no: `CSV record row ${record.source_row}`,
      revision: null,
      external_url: source.url,
      notes: `Source file: ${path.join(root, record.source)}\nSHA-256: ${source.sha256}\nSource row: ${record.source_row}\nSource reference only; no production, fleet total or DDC fitment approval inferred.`,
      sales_id: null,
      created_at: null,
    });
  }
}
assert.equal(
  new Set(documents.map((document) => document.id)).size,
  documents.length,
);
const output = {
  version: sha(JSON.stringify(manifest)),
  source_root: root,
  sources: manifest,
  source_drift: drift,
  summary: {
    source_files: manifest.length,
    source_records: records.length,
    model_source_rows: records.filter((record) => record.kind === "model")
      .length,
    model_families: models.length,
    brands: manufacturers.length,
  },
  tables: {
    manufacturers,
    machine_models: models,
    document_references: documents,
  },
};
fs.writeFileSync(
  "src/ddc/data/machineModels.json",
  `${JSON.stringify(output, null, 2)}\n`,
  "utf8",
);
fs.writeFileSync(
  "docs/ddc/machine-model-import-audit.json",
  `${JSON.stringify({ version: output.version, ...output.summary, sources: manifest, source_drift: drift, model_keys: models.map((model) => ({ id: model.id, name: model.model_name })) }, null, 2)}\n`,
  "utf8",
);
process.stdout.write(`${JSON.stringify(output.summary, null, 2)}\n`);
