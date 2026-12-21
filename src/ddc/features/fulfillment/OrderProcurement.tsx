import { useState } from "react";
import {
  Box,
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  FileText,
  PackageOpen,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { isImportedOrder } from "@/ddc/domain/fulfillment";
import { catalogMedia } from "../catalogMedia";
import { OrderExport, OrderRange } from "./OrderDesktop";
import { inventoryCode } from "./inventoryCode";
import type { FulfillmentRecord } from "./client";
import { RegisterPagination } from "./OrderTable";
import { type OrderRow } from "./register";
import { dateText, statusText, useText } from "./presentation";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function OrderProcurement({
  rows,
  customer,
  onOpen,
  onEdit,
}: {
  rows: OrderRow[];
  customer: (id: string) => string;
  onOpen: (id: string, tab: "procurement") => void;
  onEdit: (record: FulfillmentRecord) => void;
}) {
  const t = useText();
  const [purchaseOrders, setPurchaseOrders] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState("");
  const [dates, setDates] = useState({ from: "", to: "" });
  const [page, setPage] = useState(1);
  const eligible = rows.filter(
    ({ record: { canEdit, data }, summary }) =>
      canEdit &&
      summary.jobStatus !== "delivered" &&
      ["unassessed", "not_required", "rejected"].includes(data.prStatus),
  );
  const scope = rows.filter(
    ({ record: { data } }) =>
      (!purchaseOrders || !!data.poNumber) &&
      (!dates.from ||
        (!!data.promisedDate && data.promisedDate >= dates.from)) &&
      (!dates.to || (!!data.promisedDate && data.promisedDate <= dates.to)),
  );
  const entries = scope
    .flatMap((row) =>
      row.record.data.lines.map((line, index) => ({
        row,
        line,
        index,
        amount: row.summary.lines[index],
        key: JSON.stringify([row.record.id, line.id]),
      })),
    )
    .filter(({ row, line, amount }) =>
      purchaseOrders
        ? !!line.prQty
        : !!line.prQty ||
          !!amount.shortageQty ||
          (row.record.data.prStatus === "unassessed" && amount.toShipQty > 0) ||
          (["draft", "rejected"].includes(row.record.data.prStatus) &&
            !row.record.data.lines.some((item) => item.prQty)),
    )
    .sort(
      (a, b) =>
        Number(b.row.record.data.prStatus === "submitted") -
          Number(a.row.record.data.prStatus === "submitted") ||
        Number(!!b.amount.shortageQty) - Number(!!a.amount.shortageQty),
    );
  const filtered = entries.filter(
    ({ row, amount }) =>
      !status ||
      (status === "short"
        ? !!amount.shortageQty
        : row.record.data.prStatus === status),
  );
  const size = 5;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const activePage = Math.min(page, pages);
  const offset = (activePage - 1) * size;
  const visible = filtered.slice(offset, offset + size);
  const current = visible.find((e) => e.key === selected) ?? visible[0];
  const media = current && catalogMedia(inventoryCode(current.line.partNumber));
  const active = current?.row.record.data;
  const badge = (entry: typeof current) => {
    const state = entry.row.record.data.prStatus;
    const warn = state === "rejected";
    const pending = ["unassessed", "draft", "submitted"].includes(state);
    const Icon = warn ? TriangleAlert : pending ? Clock3 : Check;
    return (
      <span
        className="ff-badge"
        data-state={warn ? "short" : pending ? "unknown" : "ok"}
      >
        <Icon aria-hidden="true" />
        {state === "unassessed"
          ? t("รอประเมิน", "Unassessed")
          : statusText(state, t)}
      </span>
    );
  };
  const stages = [
    [t("สร้าง PR", "Create PR"), active?.prNumber],
    [
      t("อนุมัติ PR", "Approve PR"),
      active && ["approved", "ordered", "received"].includes(active.prStatus),
    ],
    [t("สร้าง PO", "Issue PO"), active?.poNumber],
    [t("รับสินค้า", "Receive goods"), active?.prStatus === "received"],
  ] as const;
  const label = (record: FulfillmentRecord) => {
    const { orderNo, orderDate, customerOrder } = record.data;
    const so = customerOrder?.salesOrderNo;
    return so && !isImportedOrder(so)
      ? so
      : isImportedOrder(orderNo)
        ? dateText(orderDate, t)
        : orderNo;
  };
  const filter = (value: string) => {
    setStatus(value);
    setPage(1);
  };
  return (
    <div className="od-board od-procurement">
      <header className="od-top">
        <h1 className="ag-title">
          {t("ติดตามจัดซื้อ (Procurement)", "Procurement")}
        </h1>
        <OrderExport entries={filtered} />
        {eligible.length > 0 && (
          <Dialog open={choosing} onOpenChange={setChoosing}>
            <DialogTrigger className="ff-primary">
              <Plus aria-hidden="true" />
              {t("สร้าง PR ใหม่", "New PR")}
            </DialogTrigger>
            <DialogContent className="max-h-[80dvh] overflow-auto">
              <DialogTitle>
                {t(
                  "เลือกออเดอร์เพื่อจัดทำใบขอซื้อ",
                  "Choose an order to prepare a PR",
                )}
              </DialogTitle>
              {eligible.map(({ record }) => (
                <button
                  type="button"
                  className="rounded-lg border p-3 text-left hover:bg-muted"
                  key={record.id}
                  onClick={() => {
                    setChoosing(false);
                    onEdit(record);
                  }}
                >
                  <strong>
                    {label(record)} · {customer(record.data.companyId)}
                  </strong>
                  <p>
                    {record.data.lines[0].partNumber} ·{" "}
                    {record.data.lines.length} {t("รายการ", "lines")}
                  </p>
                </button>
              ))}
            </DialogContent>
          </Dialog>
        )}
      </header>
      <div className="od-modes">
        {[
          t("PR (ใบขอซื้อ)", "PR (Requisitions)"),
          t("PO (ใบสั่งซื้อ)", "PO (Orders)"),
        ].map((title, i) => (
          <button
            type="button"
            key={title}
            aria-pressed={purchaseOrders === !!i}
            onClick={() => {
              setPurchaseOrders(!!i);
              filter("");
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="od-scores">
        <button
          type="button"
          className="ag-hero"
          aria-pressed={status === "short"}
          onClick={() => filter(status === "short" ? "" : "short")}
        >
          <span>
            <Box aria-hidden="true" />
            {t("ขาดจัดสรร (Shortage)", "Allocation shortage")}
          </span>
          <strong>
            {entries
              .filter((e) => !!e.amount.shortageQty)
              .length.toLocaleString()}
          </strong>{" "}
          {t("รายการ", "lines")}
        </button>
        <button
          type="button"
          className="ff-panel"
          aria-pressed={status === "submitted"}
          onClick={() => {
            setPurchaseOrders(false);
            filter(status === "submitted" ? "" : "submitted");
          }}
        >
          <span>
            <Clock3 aria-hidden="true" />
            {t("รออนุมัติ (Pending Approval)", "Pending approval")}
          </span>
          <strong>
            {scope.filter((e) => e.record.data.prStatus === "submitted").length}
          </strong>{" "}
          PR
        </button>
        <div className="ff-panel">
          {t("ช่วงส่งตามสัญญาลูกค้า", "Promised to customer")}
          <OrderRange
            range={dates}
            label={t("ทุกวัน", "All dates")}
            onChange={(v) => {
              setDates(v);
              setPage(1);
            }}
          />
          <label>
            {t("สถานะ", "Status")}
            <select value={status} onChange={(e) => filter(e.target.value)}>
              <option value="">{t("ทั้งหมด", "All")}</option>
              <option value="short">
                {t("ขาดจัดสรร", "Allocation shortage")}
              </option>
              {(
                [
                  "unassessed",
                  "not_required",
                  "draft",
                  "submitted",
                  "approved",
                  "rejected",
                  "ordered",
                  "received",
                ] as const
              )
                .filter(
                  (s) => !purchaseOrders || s === "ordered" || s === "received",
                )
                .map((s) => (
                  <option key={s} value={s}>
                    {statusText(s, t)}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </div>
      <div className="ff-panel od-table-wrap">
        <table
          className="od-table"
          aria-label={t("ทะเบียนจัดซื้อ", "Procurement register")}
        >
          <thead>
            <tr>
              <th>
                PR
                <br />
                {t("(ใบขอซื้อ)", "")}
              </th>
              <th>
                PO
                <br />
                {t("(ใบสั่งซื้อ)", "")}
              </th>
              <th>{t("ลูกค้า", "Customer")}</th>
              <th>{t("อะไหล่ (Part)", "Part")}</th>
              <th>{t("ขอซื้อ", "PR qty")}</th>
              <th>{t("กำหนดส่งลูกค้า", "Promised date")}</th>
              <th>{t("สถานะ PR", "PR status")}</th>
              <th>{t("ออเดอร์", "Order")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((entry) => {
              const {
                row: { record },
                key,
                line,
              } = entry;
              return (
                <tr
                  key={key}
                  data-selected={key === current.key}
                  onClick={(event) => {
                    setSelected(key);
                    if (
                      !(event.target as Element).closest("input, label, button")
                    )
                      onOpen(record.id, "procurement");
                  }}
                >
                  <td>
                    <label>
                      <input
                        type="radio"
                        name="pr-line"
                        aria-label={line.partNumber + " · " + label(record)}
                        checked={key === current.key}
                        onChange={() => setSelected(key)}
                      />
                      {record.data.prNumber || "—"}
                    </label>
                  </td>
                  <td>{record.data.poNumber || "—"}</td>
                  <td>{customer(record.data.companyId)}</td>
                  <td>
                    <strong>{line.partNumber}</strong>
                  </td>
                  <td>
                    {line.prQty == null
                      ? "—"
                      : line.prQty.toLocaleString() + " " + line.unit}
                  </td>
                  <td>
                    {record.data.promisedDate ? (
                      <>
                        <CalendarDays aria-hidden="true" />{" "}
                        {dateText(record.data.promisedDate, t)}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{badge(entry)}</td>
                  <td>
                    <button
                      className="od-link"
                      onClick={() => onOpen(record.id, "procurement")}
                    >
                      {label(record)} <ExternalLink aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length && (
          <p role="status" className="p-6 text-center text-muted-foreground">
            {t(
              "ไม่มีรายการจัดซื้อในมุมมองนี้",
              "No matching procurement entries.",
            )}
          </p>
        )}
        {pages > 1 && (
          <RegisterPagination
            page={activePage}
            pages={pages}
            total={filtered.length}
            start={offset + 1}
            end={offset + visible.length}
            onPage={setPage}
          />
        )}
      </div>
      {current && active && (
        <section className="ff-panel od-preview">
          <h2>
            <FileText aria-hidden="true" />
            {t("รายละเอียดรายการที่เลือก", "Selected line")} ·{" "}
            {active.prNumber || current.line.partNumber}
            <button
              className="ff-outline ml-auto"
              type="button"
              onClick={() => onOpen(current.row.record.id, "procurement")}
            >
              {t("ดูรายละเอียด", "View details")}
            </button>
            {current.row.record.canEdit && (
              <button
                className="ff-primary"
                type="button"
                onClick={() => onEdit(current.row.record)}
              >
                {t("แก้ไข PR / PO", "Edit PR / PO")}
              </button>
            )}
          </h2>
          <div>
            <figure>
              {media ? (
                <>
                  <img src={media.src} alt={media.name} />
                  <figcaption>
                    {media.kind === "cad"
                      ? "CAD"
                      : t("ภาพจำลอง", "Illustration")}
                  </figcaption>
                </>
              ) : (
                <PackageOpen aria-hidden="true" />
              )}
            </figure>
            <dl>
              <dt>{t("อะไหล่", "Part")}</dt>
              <dd>{current.line.partNumber}</dd>
              <dt>{t("สถานะ", "Status")}</dt>
              <dd>{badge(current)}</dd>
              <dt>{t("ขาดจัดสรร", "Shortage")}</dt>
              <dd className={current.amount.shortageQty ? "od-short" : ""}>
                {current.amount.shortageQty == null
                  ? t("ไม่ทราบ", "Unknown")
                  : current.amount.shortageQty.toLocaleString() +
                    " " +
                    current.line.unit}
              </dd>
              <dt>{t("ออเดอร์", "Order")}</dt>
              <dd>
                <button
                  className="od-link"
                  type="button"
                  onClick={() => onOpen(current.row.record.id, "procurement")}
                >
                  {label(current.row.record)}{" "}
                  <ExternalLink aria-hidden="true" />
                </button>
              </dd>
            </dl>
            <div>
              <strong>{t("ลำดับงานจัดซื้อ", "Procurement stages")}</strong>
              <ol className="od-trace">
                {stages.map(([title, complete]) => (
                  <li key={title} data-complete={!!complete}>
                    <span>{complete && <Check aria-hidden="true" />}</span>
                    {title}
                    <small>
                      {typeof complete === "string" ? complete : null}
                    </small>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
