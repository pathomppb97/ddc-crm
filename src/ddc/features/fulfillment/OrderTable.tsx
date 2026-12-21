import { usePreview } from "@/ddc/desktop/preview";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Ellipsis,
  Package,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useNavigate } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isImportedOrder } from "@/ddc/domain/fulfillment";
import { lineItemUnit } from "@/ddc/domain/dashboardSalesTrend";
import type { DetailTab } from "./OrderDetail";
import { dateText, days, statusText, useText } from "./presentation";
import {
  nextAction,
  matches,
  orderIdentity,
  orderQuantityText,
  pageNumbers,
  type OrderRow,
} from "./register";

export function OrderTable({
  desktop = false,
  rows,
  customer,
  onOpen,
  onEdit,
}: {
  desktop?: boolean;
  rows: OrderRow[];
  customer: (id: string) => string;
  onOpen: (id: string, tab?: DetailTab) => void;
  onEdit?: (record: OrderRow["record"]) => void;
}) {
  const t = useText();
  if (desktop)
    return (
      <DesktopTable
        rows={rows}
        customer={customer}
        onOpen={onOpen}
        onEdit={onEdit}
      />
    );
  return (
    <table className="ff-table" aria-label={t("รายการออเดอร์", "Orders")}>
      <thead>
        <tr>
          <th scope="col">{t("ลูกค้า / ออเดอร์", "Customer / Order")}</th>
          <th scope="col">{t("สินค้า / ยอดสั่ง", "Products / Qty")}</th>
          <th scope="col">{t("การจัดสรร", "Allocation")}</th>
          <th scope="col">{t("จัดซื้อ / จัดส่ง", "PR / Delivery")}</th>
          <th scope="col">{t("วันส่งตามสัญญา", "Promised date")}</th>
          <th scope="col">{t("ขั้นตอนถัดไป", "Next step")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const { record, summary, short, unchecked } = row;
          const data = record.data;
          const { title, subtitle } = orderIdentity(
            data,
            customer(data.companyId),
            t,
          );
          const more = data.lines.length - 1;
          const request =
            !data.promisedDate && data.customerOrder?.deliveryRequest;
          const action = nextAction(row, t);
          const stock = short
            ? t("จัดสรรไม่ครบ", "Shortage")
            : unchecked
              ? t("รอยืนยันยอด", "Unconfirmed")
              : t("จัดสรรครบ", "Covered");
          const Icon = short ? CircleAlert : unchecked ? Clock : CheckCircle2;
          const late = (summary.daysLate ?? 0) > 0;
          return (
            <tr key={record.id}>
              <td>
                <button
                  type="button"
                  className="ff-order"
                  onClick={() => onOpen(record.id)}
                >
                  <span>{title}</span>
                  <ChevronRight aria-hidden="true" />
                </button>
                <span className="ff-sub ff-order-reference">{subtitle}</span>
                {summary.jobStatus === "on_hold" && (
                  <strong className="ff-hold">
                    {statusText("on_hold", t)}
                  </strong>
                )}
              </td>
              <td>
                <span className="ff-product">
                  {data.lines[0].partNumber}
                  {more > 0 && (
                    <span className="ff-more-products">
                      {" "}
                      {t(`และอีก ${more} รายการ`, `+ ${more} more`)}
                    </span>
                  )}
                </span>
                <strong className="ff-ordered">
                  {more > 0 && t("รวม ", "Total ")}
                  {orderQuantityText(data.lines, t)}
                </strong>
              </td>
              <td>
                <span
                  className="ff-badge"
                  data-state={short ? "short" : unchecked ? "unknown" : "ok"}
                >
                  <Icon aria-hidden="true" />
                  {stock}
                </span>
              </td>
              <td>
                <span className="ff-sub">
                  {data.prStatus === "unassessed"
                    ? t("ยังไม่ประเมิน PR", "PR unassessed")
                    : statusText(data.prStatus, t)}
                </span>
                <span className="ff-dispatch">
                  <Truck aria-hidden="true" />
                  {statusText(summary.deliveryStatus, t)}
                </span>
              </td>
              <td>
                {request ? (
                  <span className="ff-request">
                    <span className="ff-sub">
                      {t("ยังไม่ระบุวันตามสัญญา", "No promised date")}
                    </span>
                    {t("ช่วงที่ขอ", "Requested")} {request}
                  </span>
                ) : (
                  <span className="ff-due" data-late={late}>
                    <Calendar aria-hidden="true" />
                    <span>
                      <span className="ff-mobile-label">
                        {t("วันส่งตามสัญญา", "Promised date")}{" "}
                      </span>
                      {dateText(data.promisedDate, t)}
                    </span>
                  </span>
                )}
                {summary.finalReceiptDate ? (
                  <span className="ff-sub">
                    {t("ใช้จริง", "Actual")} {days(summary.actualLeadDays, t)}
                  </span>
                ) : (
                  data.etaDate && (
                    <span className="ff-sub">
                      ETA {dateText(data.etaDate, t)}
                    </span>
                  )
                )}
                {late && (
                  <span className="ff-late">
                    {t("ช้า", "Late by")} {days(summary.daysLate, t)}
                  </span>
                )}
              </td>
              <td>
                <button
                  type="button"
                  className="ff-next"
                  onClick={() => onOpen(record.id, action.tab)}
                >
                  <span>{action.label}</span>
                  <ChevronRight aria-hidden="true" />
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DispatchMeter({ row }: { row: OrderRow }) {
  const t = useText();
  const groups = new Map<string, { ordered: number; shipped: number }>();
  row.record.data.lines.forEach((line, i) => {
    const unit = lineItemUnit(line);
    const amount = groups.get(unit) ?? { ordered: 0, shipped: 0 };
    amount.ordered += Math.round(line.orderedQty * 1000);
    amount.shipped += Math.round(row.summary.lines[i].shippedQty * 1000);
    groups.set(unit, amount);
  });
  return Array.from(groups, ([unit, { ordered, shipped }]) => (
    <div key={unit} className="od-meter">
      <span>
        {(shipped / 1000).toLocaleString()} /{" "}
        {(ordered / 1000).toLocaleString()}{" "}
        {unit === "blade" ? t("ใบ", "blades") : unit}
      </span>
      <progress
        aria-label={t("สัดส่วนส่งออก", "Dispatched fraction") + " · " + unit}
        max={ordered}
        value={shipped}
      />
      <strong>{Math.floor((shipped * 100) / ordered)}%</strong>
    </div>
  ));
}

function DesktopTable({
  rows,
  customer,
  onOpen,
  onEdit,
}: Parameters<typeof OrderTable>[0]) {
  const t = useText();
  const navigate = useNavigate();
  const preview = usePreview();
  return (
    <table
      className="ff-table od-table"
      aria-label={t("รายการออเดอร์", "Orders")}
    >
      <thead>
        <tr>
          <th scope="col">{t("SO / วันรับ", "SO / Ordered")}</th>
          <th scope="col">{t("ลูกค้า", "Customer")}</th>
          <th scope="col">{t("สินค้า (Part)", "Product")}</th>
          <th scope="col">{t("ส่งออกแล้ว", "Dispatched")}</th>
          <th scope="col">{t("กำหนดส่ง", "Promised date")}</th>
          <th scope="col">{t("สถานะ", "Status")}</th>
          <th scope="col">{t("จัดการ", "Actions")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const { record, summary } = row;
          const { data, id } = record;
          const name = customer(data.companyId);
          const so = data.customerOrder?.salesOrderNo;
          const imported = isImportedOrder(data.orderNo);
          const late = matches("late", row);
          const held = matches("hold", row);
          const purchasing = matches("purchasing", row);
          const complete = matches("complete", row);
          const allocated = matches("allocated", row);
          const action = nextAction(row, t);
          const Icon =
            late || held
              ? CircleAlert
              : complete
                ? CheckCircle2
                : purchasing
                  ? ShoppingCart
                  : allocated
                    ? Package
                    : Truck;
          const label = held
            ? statusText("on_hold", t)
            : late
              ? t("เกินกำหนด", "Overdue")
              : purchasing
                ? statusText(data.prStatus, t)
                : allocated
                  ? t("จัดสรรครบ", "Allocated")
                  : statusText(summary.deliveryStatus, t);
          const ref =
            so && !isImportedOrder(so) ? so : imported ? null : data.orderNo;
          return (
            <tr key={id}>
              <td>
                {ref ? (
                  <button
                    type="button"
                    className="ff-order"
                    onClick={() => onOpen(id)}
                  >
                    {ref}
                  </button>
                ) : (
                  "—"
                )}
                {!imported && ref !== data.orderNo && (
                  <small>{data.orderNo}</small>
                )}
                <small>{dateText(data.orderDate, t)}</small>
              </td>
              <td>
                <button
                  type="button"
                  className="od-customer"
                  onClick={() => onOpen(id)}
                >
                  {name}
                </button>
                {data.customerOrder?.contact && (
                  <small>{data.customerOrder.contact}</small>
                )}
              </td>
              <td>
                {data.lines[0].partNumber}
                {data.lines.length > 1 && (
                  <small>
                    {t("และอีก", "and")} {data.lines.length - 1}{" "}
                    {t("รายการ", "more")}
                  </small>
                )}
              </td>
              <td>
                <DispatchMeter row={row} />
              </td>
              <td>
                {data.promisedDate ? (
                  <span className="ff-due" data-late={late}>
                    <Calendar aria-hidden="true" />
                    {dateText(data.promisedDate, t)}
                  </span>
                ) : (
                  <>
                    <small>
                      {t("ยังไม่ระบุวันตามสัญญา", "No promised date")}
                    </small>
                    {data.customerOrder?.deliveryRequest && (
                      <span>
                        {t("ขอ", "Requested")}{" "}
                        {data.customerOrder.deliveryRequest}
                      </span>
                    )}
                  </>
                )}
                {summary.finalReceiptDate ? (
                  <small>
                    {t("ใช้จริง", "Actual")} {days(summary.actualLeadDays, t)}
                  </small>
                ) : (
                  data.etaDate && <small>ETA {dateText(data.etaDate, t)}</small>
                )}
                {late && (
                  <small className="ff-late">
                    {t("ช้า", "Late by")} {days(summary.daysLate, t)}
                  </small>
                )}
              </td>
              <td>
                <button
                  type="button"
                  className="ff-badge"
                  title={[
                    action.label,
                    statusText(data.prStatus, t),
                    statusText(summary.deliveryStatus, t),
                  ].join(" · ")}
                  data-state={
                    held || late ? "short" : purchasing ? "unknown" : "ok"
                  }
                  onClick={() => onOpen(id, action.tab)}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </button>
                {row.short ? (
                  <small className="ff-late">
                    {t("จัดสรรไม่ครบ", "Shortage")}
                  </small>
                ) : (
                  row.unchecked && (
                    <small>{t("รอยืนยันยอด", "Unconfirmed")}</small>
                  )
                )}
              </td>
              <td>
                <div className="od-row-actions">
                  <button
                    type="button"
                    className="od-view"
                    aria-label={
                      t("ดูรายละเอียด", "View details") + " · " + name
                    }
                    onClick={() => onOpen(id)}
                  >
                    {t("รายละเอียด", "Details")}
                  </button>
                  {record.canEdit && onEdit && (
                    <button
                      type="button"
                      className="od-edit"
                      aria-label={t("แก้ไขงาน", "Edit order") + " · " + name}
                      onClick={() => onEdit(record)}
                    >
                      {t("แก้ไข", "Edit")}
                    </button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className="ff-outline"
                      aria-label={t("จัดการ", "Actions") + " · " + name}
                    >
                      <Ellipsis aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onOpen(id, action.tab)}>
                        {action.label}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onOpen(id, "stock")}>
                        {t("สินค้าและสต็อก", "Products & stock")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onOpen(id, "procurement")}
                      >
                        {t("จัดซื้อ PR / PO", "Purchasing PR / PO")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          (preview ?? navigate)(
                            "/fulfillment?tab=shipments&shipment=" +
                              encodeURIComponent(id),
                          )
                        }
                      >
                        {t("ติดตามการจัดส่ง", "Track shipment")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onOpen(id, "history")}>
                        {t("บันทึกและประวัติ", "History")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function RegisterPagination({
  page,
  pages,
  total,
  start,
  end,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  start: number;
  end: number;
  onPage: (page: number) => void;
}) {
  const t = useText();
  return (
    <footer className="ff-pagination">
      <span aria-live="polite">
        {start}–{end} {t("จาก", "of")} {total}{" "}
        {t("งาน", total === 1 ? "order" : "orders")}
      </span>
      {pages > 1 && (
        <nav aria-label={t("หน้ารายการออเดอร์", "Order pages")}>
          <button
            type="button"
            disabled={page === 1}
            aria-label={t("ก่อนหน้า", "Previous")}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          {pageNumbers(page, pages).map((n) => (
            <button
              key={n}
              type="button"
              aria-current={page === n ? "page" : undefined}
              aria-label={t("หน้า", "Page") + " " + n}
              onClick={() => onPage(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            disabled={page === pages}
            aria-label={t("ถัดไป", "Next")}
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </footer>
  );
}
