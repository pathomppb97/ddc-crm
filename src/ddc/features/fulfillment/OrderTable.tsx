import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Truck,
} from "lucide-react";
import type { DetailTab } from "./OrderDetail";
import { dateText, days, statusText, useText } from "./presentation";
import {
  nextAction,
  orderIdentity,
  orderQuantityText,
  pageNumbers,
  type OrderRow,
} from "./register";

export function OrderTable({
  rows,
  customer,
  onOpen,
}: {
  rows: OrderRow[];
  customer: (id: string) => string;
  onOpen: (id: string, tab?: DetailTab) => void;
}) {
  const t = useText();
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
