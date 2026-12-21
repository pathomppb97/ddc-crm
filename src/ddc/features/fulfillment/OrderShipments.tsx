import { useState } from "react";
import { OrderPreviewLink } from "./OrderPreviewLink";
import { Link, useSearchParams } from "react-router";
import { provinceName } from "@/ddc/desktop/provinceNames";
import { ProvinceMap } from "@/ddc/desktop/ProvinceMap";
import {
  ArrowLeft,
  Barcode,
  Box,
  CalendarDays,
  Check,
  CircleCheck,
  Clock3,
  Copy,
  FileCheck2,
  FileDown,
  MapPinned,
  Package,
  Pencil,
  Store,
  Truck,
  Warehouse,
} from "lucide-react";
import type { RaRecord } from "ra-core";
import { isImportedOrder } from "@/ddc/domain/fulfillment";
import type { FulfillmentRecord } from "./client";
import type { OrderRow } from "./register";
import { dateText, days, statusText, useText } from "./presentation";

type CustomerInfo = RaRecord & {
  latitude?: number;
  longitude?: number;
  city?: string;
  province?: string;
};
export function OrderShipments({
  rows,
  customer,
  companies,
  onOpen,
  onEdit,
}: {
  rows: OrderRow[];
  customer: (id: string) => string;
  companies: CustomerInfo[];
  onOpen: (id: string, tab: "delivery") => void;
  onEdit: (record: FulfillmentRecord, section: "delivery" | "receipt") => void;
}) {
  const t = useText();
  const [params, setParams] = useSearchParams();
  const [copyStatus, setCopyStatus] = useState("");
  const status = params.get("shipment");
  const chosen = status
    ? rows.find(({ record }) => record.id === status)
    : (rows.find(({ record }) => record.data.shipments.length) ?? rows[0]);
  const options = rows.map(({ record }) => {
    const data = record.data;
    const so = data.customerOrder?.salesOrderNo;
    const label =
      so && !isImportedOrder(so)
        ? so
        : isImportedOrder(data.orderNo)
          ? dateText(data.orderDate, t)
          : data.orderNo;
    return (
      <option key={record.id} value={record.id}>
        {label} · {customer(data.companyId)} · {data.lines[0].partNumber}
      </option>
    );
  });
  function change(id: string) {
    const next = new URLSearchParams(params);
    next.set("shipment", id);
    setParams(next);
    setCopyStatus("");
  }
  const header = (
    <header className="od-top">
      <Link
        to="/fulfillment"
        aria-label={t("กลับทะเบียนงาน", "Back to register")}
      >
        <ArrowLeft aria-hidden="true" />
      </Link>
      <h1 className="ag-title">{t("ติดตามการจัดส่ง", "Shipment tracking")}</h1>
      {options.length > 0 && (
        <select
          aria-label={t("เลือกออเดอร์", "Select order")}
          value={chosen?.record.id ?? ""}
          onChange={(e) => change(e.target.value)}
        >
          {!chosen && (
            <option value="" disabled>
              {t("เลือกออเดอร์", "Select order")}
            </option>
          )}
          {options}
        </select>
      )}
    </header>
  );
  if (!chosen)
    return (
      <div className="od-board">
        {header}
        <p className="ff-panel p-5" role="status">
          {t(
            "ไม่พบออเดอร์ที่เปิดได้ด้วยบัญชีนี้",
            "No matching order is available.",
          )}
        </p>
      </div>
    );
  const { record, summary } = chosen;
  const { data } = record;
  const so = data.customerOrder?.salesOrderNo;
  const customerName = customer(data.companyId);
  const company = companies.find((c) => String(c.id) === data.companyId);
  const province = provinceName(company?.province);
  const coordinates =
    company?.latitude != null &&
    company.longitude != null &&
    Number.isFinite(Number(company.latitude)) &&
    Number.isFinite(Number(company.longitude)) &&
    Math.abs(company.latitude) <= 90 &&
    Math.abs(company.longitude) <= 180 &&
    (Number(company.latitude) || Number(company.longitude))
      ? Number(company.latitude) + "," + Number(company.longitude)
      : null;
  const ordered = [...data.shipments].sort((a, b) =>
    a.shippedDate.localeCompare(b.shippedDate),
  );
  const references = Array.from(new Set(ordered.map((s) => s.reference)));
  const actual = summary.finalReceiptDate;
  const dispatched = !!ordered.length;
  const awaitingReceipt = summary.lines.some((line) => line.inTransitQty > 0);
  const stages = [
    {
      title: t("รับออเดอร์", "Order received"),
      date: data.orderDate,
      icon: Box,
    },
    {
      title: t("ส่งออกจากคลัง", "Dispatched"),
      date: ordered[0]?.shippedDate,
      icon: Warehouse,
    },
    {
      title:
        dispatched && !actual
          ? statusText(summary.deliveryStatus, t)
          : t("กำลังขนส่ง", "In transit"),
      date: null,
      icon: Truck,
    },
    {
      title: t("ลูกค้ารับครบ", "Delivered in full"),
      date: actual,
      icon: CircleCheck,
    },
  ];
  const active = actual ? 3 : dispatched ? 2 : 1;
  const reference = references.join(" · ");
  const timeline = ordered
    .flatMap((s) => {
      const line = data.lines.find((l) => l.id === s.lineId);
      const part =
        line?.partNumber +
        " · " +
        s.quantity.toLocaleString() +
        " " +
        line?.unit;
      const info = {
        key: s.id,
        date: s.shippedDate,
        received: false,
        part,
        reference: s.reference,
      };
      return s.receivedDate
        ? [info, { ...info, date: s.receivedDate, received: true }]
        : [info];
    })
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || Number(a.received) - Number(b.received),
    );
  return (
    <div className="od-board od-shipment">
      {header}
      <section className="ff-panel od-shipping-head">
        <span>
          <Package aria-hidden="true" />
        </span>
        <div>
          <h2>
            {dispatched
              ? "Shipment " + references[0]
              : statusText("not_shipped", t)}
            {references.length > 1 ? " +" + (references.length - 1) : ""}
            {so && !isImportedOrder(so)
              ? "  |  " + so
              : !isImportedOrder(data.orderNo)
                ? "  |  " + data.orderNo
                : ""}
          </h2>
          <p>
            <strong>{t("ลูกค้า", "Customer")}</strong> {customerName} ·{" "}
            <strong>{t("สินค้า", "Part")}</strong> {data.lines[0].partNumber}
            {data.lines.length > 1 ? " +" + (data.lines.length - 1) : ""}
          </p>
        </div>
        <button
          className="ff-outline"
          type="button"
          onClick={() => onOpen(record.id, "delivery")}
        >
          <FileDown aria-hidden="true" />
          {t("ดูออเดอร์", "View order")}
        </button>
        {record.canEdit && (
          <button
            type="button"
            className="ff-primary"
            onClick={() =>
              onEdit(record, awaitingReceipt ? "receipt" : "delivery")
            }
          >
            <Pencil aria-hidden="true" />
            {awaitingReceipt
              ? t("บันทึกรับสินค้า", "Record receipt")
              : t("แก้ไขการจัดส่ง", "Edit dispatches")}
          </button>
        )}
        <OrderPreviewLink
          className="ff-outline"
          to={"/companies/" + encodeURIComponent(data.companyId) + "/show"}
        >
          <Store aria-hidden="true" />
          {t("ข้อมูลติดต่อ", "Customer profile")}
        </OrderPreviewLink>
      </section>
      <ol className="ff-panel od-trace">
        {stages.map(({ title, date, icon: Icon }, i) => {
          const complete = i < active || !!actual;
          return (
            <li
              key={i}
              data-complete={complete}
              aria-current={i === active ? "step" : undefined}
            >
              <span>
                {complete ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Icon aria-hidden="true" />
                )}
              </span>
              {title}
              <small>
                {date
                  ? dateText(date, t)
                  : i === active
                    ? t("รอยืนยัน", "Awaiting confirmation")
                    : ""}
              </small>
            </li>
          );
        })}
      </ol>
      <div className="od-ship-columns">
        <section className="ff-panel">
          <h2>
            <Truck aria-hidden="true" />
            {t("ภาพรวมการขนส่ง", "Shipment overview")}
          </h2>
          <div className="od-schematic" data-map={!!province}>
            {province && (
              <figure>
                <ProvinceMap
                  counts={{ [province]: 1 }}
                  selected={province}
                  key={province}
                />
                <figcaption>
                  {t("จังหวัดลูกค้า", "Customer province")} ·{" "}
                  {company?.province}
                </figcaption>
              </figure>
            )}
            <strong>
              <Warehouse aria-hidden="true" />
              {t("ส่งออก", "Dispatched")}
              <small>
                {ordered[0] ? dateText(ordered[0].shippedDate, t) : "—"}
              </small>
            </strong>
            <div>
              <Truck aria-hidden="true" />
              <span>{statusText(summary.deliveryStatus, t)}</span>
            </div>
            <strong>
              <Store aria-hidden="true" />
              {customerName}
              <small>
                {[company?.city, company?.province].filter(Boolean).join(" ")}
              </small>
            </strong>
            {coordinates && (
              <a
                className="od-link"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://www.google.com/maps/search/?api=1&query=" +
                  coordinates
                }
              >
                <MapPinned aria-hidden="true" />
                {t("ดูพิกัดลูกค้า", "View customer coordinates")}
              </a>
            )}
          </div>
          <dl className="od-stats">
            <div>
              <Box aria-hidden="true" />
              <dt>{t("ใบส่งของ / Tracking", "Dispatch refs")}</dt>
              <dd>{references.length}</dd>
            </div>
            <div>
              <Clock3 aria-hidden="true" />
              <dt>
                {actual
                  ? t("เวลาที่ใช้", "Lead time")
                  : t("เวลาที่ผ่านไป", "Elapsed")}
              </dt>
              <dd>{days(summary.elapsedDays, t)}</dd>
            </div>
            <div>
              <CalendarDays aria-hidden="true" />
              <dt>{t("ตามสัญญา", "Promised")}</dt>
              <dd>{dateText(data.promisedDate, t)}</dd>
            </div>
          </dl>
        </section>
        <section className="ff-panel">
          <h2>
            <Box aria-hidden="true" />
            {t("รายละเอียดการจัดส่ง", "Shipment details")}
          </h2>
          <dl className="od-stats">
            <div>
              <Truck aria-hidden="true" />
              <dt>{t("สถานะ", "Status")}</dt>
              <dd>{statusText(summary.deliveryStatus, t)}</dd>
            </div>
            <div>
              <Barcode aria-hidden="true" />
              <dt>{t("ใบส่งของ / Tracking", "Dispatch refs")}</dt>
              <dd>
                {reference || "—"}{" "}
                {reference && (
                  <button
                    type="button"
                    aria-label={t(
                      "คัดลอกเลขใบส่งของ",
                      "Copy dispatch references",
                    )}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(reference);
                        setCopyStatus(t("คัดลอกแล้ว", "Copied"));
                      } catch {
                        setCopyStatus(t("คัดลอกไม่สำเร็จ", "Could not copy"));
                      }
                    }}
                  >
                    <Copy aria-hidden="true" />
                  </button>
                )}
                <small role="status">{copyStatus}</small>
              </dd>
            </div>
            <div>
              <CalendarDays aria-hidden="true" />
              <dt>{t("กำหนดส่ง (ETA)", "ETA")}</dt>
              <dd>{dateText(data.etaDate, t)}</dd>
            </div>
          </dl>
          <h3>
            <Clock3 aria-hidden="true" />
            {t("ไทม์ไลน์การจัดส่ง", "Shipment timeline")}
          </h3>
          <ol className="od-events">
            {timeline.map((e) => (
              <li key={e.key + "-" + e.received}>
                <CircleCheck aria-hidden="true" />
                <time dateTime={e.date}>{dateText(e.date, t)}</time>
                <div>
                  <strong>
                    {e.received
                      ? t("ลูกค้ารับ", "Customer receipt")
                      : t("ส่งออกจากคลัง", "Dispatched")}{" "}
                    · {e.reference}
                  </strong>
                  <small>{e.part}</small>
                </div>
              </li>
            ))}
            {!actual && (
              <li>
                <Truck aria-hidden="true" />
                <span>
                  {dispatched
                    ? t("รอยืนยัน", "Unconfirmed")
                    : t("รอจัดส่ง", "Pending")}
                </span>
                <strong>
                  {dispatched
                    ? t(
                        "ยังไม่มีหลักฐานลูกค้ารับครบ",
                        "Full receipt not confirmed",
                      )
                    : t("ยังไม่มีรายการจัดส่ง", "No dispatches recorded")}
                </strong>
              </li>
            )}
          </ol>
        </section>
      </div>
      <section className="ff-panel od-shipping-head">
        <span>
          <FileCheck2 aria-hidden="true" />
        </span>
        <div>
          <h2>{t("การยืนยันรับสินค้า", "Receipt confirmation")}</h2>
          <p>
            {actual
              ? dateText(actual, t)
              : t(
                  "บันทึกวันที่ลูกค้ารับจริงแยกตามรายการจัดส่ง",
                  "Record confirmed receipt dates on each dispatch line.",
                )}
          </p>
        </div>
        {record.canEdit && (
          <button
            type="button"
            className="ff-primary"
            onClick={() => onEdit(record, "delivery")}
          >
            <Pencil aria-hidden="true" />
            {t("บันทึกการจัดส่งและรับสินค้า", "Edit dispatches and receipts")}
          </button>
        )}
      </section>
    </div>
  );
}
