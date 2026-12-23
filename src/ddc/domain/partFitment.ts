/** Harvester models in the order of the DDC shear plate drawings. */
export const harvesterModels = [
  { key: "jd3520", label: "JD 3520" },
  { key: "jd570", label: "JD 570" },
  { key: "case8000", label: "CASE 8000" },
  { key: "case8010", label: "CASE 8010" },
  { key: "case7000", label: "CASE 7000" },
  { key: "case4000", label: "CASE 4000" },
  { key: "case8810", label: "CASE 8810" },
  { key: "pk", label: "PK (พัฒนกิจ)" },
  { key: "cameco", label: "CAMECO" },
  { key: "tr6", label: "TR6 (ไทยรุ่ง)" },
  { key: "tr2000", label: "TR2000 (ไทยรุ่ง)" },
] as const;
export type HarvesterModel = (typeof harvesterModels)[number]["key"];
export type HoleType = "straight" | "offset";

interface PartFitment {
  model: HarvesterModel;
  /** Set only when a drawing states it. */
  holes?: HoleType;
}

/**
 * Shear plate FG numbers per model, from drawings DDC-MC-461 to DDC-MC-472.
 * FG05 and FG35 follow the flange codes on their own drawings: sheet 461
 * prints 1DD17635 on the JA05 row, which is 1DD17605.
 */
const shearPlates: Record<HarvesterModel, number[]> = {
  jd3520: [1, 2, 3, 4, 5, 31],
  jd570: [6, 7, 8, 9, 10, 32],
  case8000: [11, 12, 13, 14, 15, 16, 35],
  case8010: [17, 18, 19, 20, 21, 22],
  case7000: [23, 34],
  case4000: [24],
  case8810: [25],
  pk: [26],
  cameco: [27, 28, 33],
  tr6: [29],
  tr2000: [30],
};
const offsetHoles = new Set([14, 22, 27, 28]);

/** Parts whose item name states the model. Hole type is not recorded. */
const namedParts: Record<string, HarvesterModel> = {
  "1DD17001": "jd3520",
  "1DD05027": "jd3520",
  "1DD17009": "jd3520",
  "1DD17002": "jd570",
  "1DD17008": "jd570",
  "1DD05026": "case8000",
  "1DD17007": "case8000",
  "1DD17004": "cameco",
  "1SK17001": "cameco",
  "1SK17002": "cameco",
};

const fitments = new Map<string, PartFitment>([
  ...Object.entries(namedParts).map(([code, model]): [string, PartFitment] => [
    code,
    { model },
  ]),
  ...harvesterModels.flatMap(({ key: model }) =>
    shearPlates[model].map((fg): [string, PartFitment] => [
      `1DD176${String(fg).padStart(2, "0")}`,
      { model, holes: offsetHoles.has(fg) ? "offset" : "straight" },
    ]),
  ),
]);

export const partFitment = (partNumber: unknown) =>
  fitments.get(
    String(partNumber ?? "")
      .trim()
      .toUpperCase(),
  );
