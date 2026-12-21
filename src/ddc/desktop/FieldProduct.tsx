import type { ReactNode } from "react";
import {
  CanAccess,
  useCanAccess,
  useGetIdentity,
  useGetList,
  useRecordContext,
} from "ra-core";
import { Link } from "react-router";
import {
  ArrowLeft,
  Barcode,
  Box,
  ClipboardPlus,
  Layers,
  MapPin,
  Package,
  ScanLine,
  Settings,
  Tractor,
} from "lucide-react";
import { useText } from "../features/fulfillment/presentation";
import { useFulfillmentAccess } from "../providers/useFulfillmentAccess";
import { canCreateSoRequest, soRequestLink } from "../layout/navAccess";
import { useRows } from "../features/useFollowUps";
import { useLocalizedName } from "../ui/labels";
import { FieldDetails } from "./FieldLinks";
import "./FieldCatalog.css";

export function FieldProduct({ status }: { status: ReactNode }) {
  const row = useRecordContext();
  const t = useText();
  const format = useLocalizedName();
  const { identity } = useGetIdentity();
  const canOrder =
    useFulfillmentAccess() && canCreateSoRequest(identity?.roleKey);
  const { canAccess: canRead } = useCanAccess({
    resource: "product_machine_applications",
    action: "list",
  });
  const { canAccess: canReadModels } = useCanAccess({
    resource: "machine_models",
    action: "list",
  });
  const { data: apps = [], isSuccess: loaded } = useGetList(
    "product_machine_applications",
    {
      filter: { product_id: row?.id },
      sort: { field: "id", order: "ASC" },
      pagination: { page: 1, perPage: 200 },
    },
    { enabled: !!row && !!canRead },
  );
  const { data: models = [] } = useRows(
    "machine_models",
    !!canReadModels && !!apps.length,
  );
  if (!row) return null;
  const master = row.custom_fields?.agriculture_master;
  const info = [
    [Settings, t("วัสดุ", "Material"), row.material],
    [Box, t("ขนาดบรรจุตามต้นฉบับ", "Source packing size"), master?.PackingSize],
    [
      ScanLine,
      t("ฉบับแก้ไขปัจจุบัน", "Current revision"),
      row.current_revision,
    ],
    [Barcode, t("รหัสสินค้า", "Part number"), row.part_number],
  ] as const;
  return (
    <article className="ag-card fd-spec">
      <Link className="fd-back" to="/catalog">
        <ArrowLeft />
        {t("แค็ตตาล็อกสินค้า", "Product catalog")}
      </Link>
      <h2 className="ag-caption">
        <Layers />
        {master?.ProductGroup || t("ข้อมูลสินค้า", "Product")}
      </h2>
      <h3>
        {row.part_number}
        {row.current_revision ? " Rev. " + row.current_revision : ""}
      </h3>
      <strong>{format({ name: row.name, name_en: row.name_en })}</strong>
      {status}
      <div className="fd-spec-tiles">
        <span>
          <Package />
          {t("หน่วย", "Unit")}
          <b>{row.uom || "—"}</b>
        </span>
        <span>
          <Tractor />
          {t("ยืนยันการใช้งาน", "Verified fitments")}
          <b>
            {canRead && loaded && apps.length
              ? apps.filter((a) => a.verification_status === "verified").length
              : "—"}
          </b>
        </span>
      </div>
      <h4>{t("ข้อมูลจำเพาะ", "Specifications")}</h4>
      <dl>
        {info.map(([Icon, label, value]) => (
          <div key={label}>
            <dt>
              <Icon />
              {label}
            </dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      {row.description && <p>{row.description}</p>}
      {canRead && apps.length > 0 && (
        <div className="fd-product-models">
          {apps.map((app) => {
            const model = models.find(
              (m) => String(m.id) === String(app.machine_model_id),
            );
            return (
              <div className="fd-fitment" key={app.id}>
                {canReadModels && model && (
                  <FieldDetails
                    resource="machine_models"
                    id={model.id}
                    context={model.model_name}
                    label={t("ดูรุ่นรถ", "View model")}
                  />
                )}
                <Link
                  className="fd-badge"
                  to={
                    "/product_machine_applications/" +
                    encodeURIComponent(app.id) +
                    "/show"
                  }
                >
                  {model?.model_name || "#" + app.machine_model_id} ·{" "}
                  {app.verification_status === "verified"
                    ? t("ยืนยันแล้ว", "Verified")
                    : t("ยังไม่ยืนยัน", "Unverified")}
                </Link>
              </div>
            );
          })}
        </div>
      )}
      <div className="fd-product-actions">
        <CanAccess resource="activities" action="create">
          <Link
            className="ag-alt"
            to={"/field-visit?productId=" + encodeURIComponent(row.id)}
          >
            <MapPin />
            {t("เพิ่มในบันทึก", "Add to visit")}
          </Link>
        </CanAccess>
        {canOrder && row.part_number && (
          <Link
            className="ag-primary"
            to={soRequestLink({ item: String(row.part_number) })}
          >
            <ClipboardPlus />
            {t("เพิ่มในคำขอ SO", "Request SO")}
          </Link>
        )}
      </div>
    </article>
  );
}
