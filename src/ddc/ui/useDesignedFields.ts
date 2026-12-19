import type { ResourceDef } from "../resources/schema";
import {
  designRows,
  groupsFor,
  usePageDesign,
  type Panel,
} from "../pages/pageDesign";

/** Fields of a panel in the order and labels chosen in the page designer. */
export function useDesignedFields(def: ResourceDef, panel: Panel) {
  const design = usePageDesign(def.name);
  const fields = new Map(def.fields.map((f) => [f.source, f]));
  const defaults = groupsFor(def.name).find((g) => g.key === panel)?.rows;
  if (!defaults || !design[panel])
    return {
      design,
      fields: def.fields.filter((f) =>
        panel === "form" ? !f.readOnly : f.list,
      ),
    };
  return {
    design,
    fields: designRows(defaults, design[panel])
      .filter((row) => row.visible)
      .map((row) => {
        const f = fields.get(row.id)!;
        const label =
          row.label === f.label.th ? f.label : { th: row.label, en: row.label };
        return { ...f, label, wide: row.wide };
      }),
  };
}
