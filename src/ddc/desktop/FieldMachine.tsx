import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useCanAccess, useListContext, type RaRecord } from "ra-core";
import {
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Factory,
  Gauge,
  Layers,
  Settings,
  Tractor,
  Wrench,
} from "lucide-react";
import { ListPagination } from "@/components/admin/list-pagination";
import harvester from "@/assets/login/sugarcane-harvester.png";
import { FilterBar } from "../ui/FilterBar";
import { withFilter } from "../ui/listFilters";
import { useRows } from "../features/useFollowUps";
import { useText } from "../features/fulfillment/presentation";
import { FieldDetails } from "./FieldLinks";

// Display only model attributes that agree across the references saved with this model.
function specifications(model?: RaRecord) {
  const notes = String(model?.notes ?? "");
  let sources: Array<{ kind: string; raw?: Record<string, unknown> }> = [];
  try {
    const rows = JSON.parse(notes.slice(notes.indexOf("[")));
    if (Array.isArray(rows))
      sources = rows.filter((row) => row?.kind === "model");
  } catch {
    /* Free-form notes remain visible in the original record. */
  }
  return (key: string) => {
    const values = [
      ...new Set(
        sources
          .map((row) => String(row.raw?.[key] ?? "").trim())
          .filter((value) => value && !/^unknown$/i.test(value)),
      ),
    ];
    return values.length === 1 ? values[0] : null;
  };
}
const groups = [
  "Base Cutter Blade",
  "Chopper Blade",
  "Sprocket (Agri)",
  "Shear Plate",
];
export function FieldMachine({ tools }: { tools: ReactNode }) {
  const t = useText();
  const {
    data = [],
    filterValues = {},
    displayedFilters,
    setFilters,
  } = useListContext();
  const [selected, setSelected] = useState<string>();
  const model = data.find((row) => String(row.id) === selected) ?? data[0];
  const { canAccess: apps } = useCanAccess({
    resource: "product_machine_applications",
    action: "list",
  });
  const { canAccess: parts } = useCanAccess({
    resource: "products",
    action: "list",
  });
  const { data: applications } = useRows(
    "product_machine_applications",
    !!apps,
  );
  const { data: products } = useRows("products", !!parts);
  const lookup = new Map(products?.map((p) => [String(p.id), p]));
  const spec = specifications(model);
  const detail = model
    ? "/machine_models/" + encodeURIComponent(model.id) + "/show"
    : "";
  const byModel = (m: RaRecord) =>
    applications?.filter((a) => String(a.machine_model_id) === String(m.id)) ??
    [];
  const groupOf = (a: RaRecord) =>
    lookup.get(String(a.product_id))?.custom_fields?.agriculture_master
      ?.ProductGroup;
  const columns = applications?.some((a) => !groups.includes(groupOf(a)))
    ? [...groups, t("อื่น ๆ", "Other")]
    : groups;
  const stats = [
    [
      Factory,
      t("ผู้ผลิต", "Manufacturer"),
      spec("Manufacturer") || spec("Brand"),
    ],
    [Settings, t("ซีรีส์", "Series"), model?.series],
    [Gauge, t("กำลังเครื่องยนต์", "Engine power"), spec("Engine_Power_HP")],
    [Wrench, t("ช่วงห่างแถวอ้อย", "Row spacing"), spec("Row_Spacing_m")],
    [Tractor, t("รูปแบบรถ", "Chassis"), spec("Chassis_Type")],
  ] as const;
  return (
    <>
      <header className="fd-top">
        <h1 className="ag-title">
          <Tractor />
          {t("รุ่นรถและการใช้งาน", "Machine applications")}
        </h1>
        <FilterBar
          search={{
            value: String(filterValues.q ?? ""),
            placeholder: t("ค้นหารุ่นรถ เช่น A8800", "Find model e.g. A8800"),
            onChange: (q) =>
              setFilters(withFilter(filterValues, "q", q), displayedFilters),
          }}
        />
        {tools}
      </header>
      {model && (
        <>
          <div className="fd-machine">
            <figure className="ag-card">
              <img src={harvester} alt="" />
              <figcaption>
                <span>
                  <CircleCheck />
                  {t("รุ่นที่เลือก", "Selected model")}
                </span>
                {spec("Model_Name") || model.model_name}
              </figcaption>
              <small>
                {t("ภาพประกอบรถตัดอ้อย", "Illustrative harvester image")}
              </small>
            </figure>
            <article className="ag-card">
              <Link to={detail}>
                {model.model_name}
                <ChevronRight />
              </Link>
              <h2>
                <Layers />
                {t("ข้อมูลเครื่องจักร", "Machine reference")}
              </h2>
              {stats.map(([Icon, label, value]) => (
                <div key={label}>
                  <Icon />
                  <span>{label}</span>
                  <b>{value || "—"}</b>
                </div>
              ))}
            </article>
          </div>
          <section className="ag-card fd-matrix">
            <h2>
              <Layers />
              {t("ตารางความเข้ากันได้ของอะไหล่", "Compatibility matrix")}
              {apps && (
                <Link to="/product_machine_applications">
                  {t("รายการทั้งหมด", "All applications")}
                  <ChevronRight />
                </Link>
              )}
            </h2>
            <table>
              <thead>
                <tr>
                  <th>{t("รุ่นรถ", "Model")}</th>
                  {columns.map((group) => (
                    <th key={group}>
                      <Settings aria-hidden="true" />
                      {group}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.id} data-selected={model === row}>
                    <td>
                      <div className="fd-model-actions">
                        <button
                          onClick={() => setSelected(String(row.id))}
                          type="button"
                          aria-pressed={model === row}
                          title={row.model_name}
                        >
                          <Tractor />
                          <span>{row.model_name}</span>
                        </button>
                        <FieldDetails
                          resource="machine_models"
                          id={row.id}
                          context={row.model_name}
                        />
                      </div>
                    </td>
                    {columns.map((group, i) => {
                      const matches = byModel(row).filter((a) =>
                        i < groups.length
                          ? groupOf(a) === group
                          : !groups.includes(groupOf(a)),
                      );
                      const verified = matches.filter(
                        (a) => a.verification_status === "verified",
                      ).length;
                      return (
                        <td key={group}>
                          {parts && apps && matches.length ? (
                            <Link
                              to={
                                matches.length === 1
                                  ? "/product_machine_applications/" +
                                    encodeURIComponent(matches[0].id) +
                                    "/show"
                                  : "/product_machine_applications?filter=" +
                                    encodeURIComponent(
                                      JSON.stringify({
                                        "id@in":
                                          "(" +
                                          matches.map((a) => a.id).join(",") +
                                          ")",
                                      }),
                                    )
                              }
                            >
                              {verified > 0 ? <CircleCheck /> : <CircleHelp />}
                              {verified}/{matches.length}{" "}
                              {t("ยืนยันแล้ว", "verified")}
                            </Link>
                          ) : (
                            <span className="fd-unconfirmed">
                              <CircleHelp />
                              {t("ไม่มีข้อมูล", "No data")}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="fd-note">
              {t(
                "แสดงจำนวนรายการยืนยันต่อรายการที่เข้าถึงได้ใน CRM โปรดตรวจสอบรหัสอะไหล่ก่อนใช้งาน",
                "Verified / accessible applications. Check the specific part number before use.",
              )}
            </p>
            <ListPagination className="fd-pagination" />
          </section>
        </>
      )}
    </>
  );
}
