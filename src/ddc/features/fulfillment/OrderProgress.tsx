import {
  CalendarCheck,
  CalendarDays,
  Check,
  ClipboardList,
  Clock3,
  Package,
  ShoppingCart,
  Truck,
} from "lucide-react";
import type {
  FulfillmentOrder,
  summarizeFulfillment,
} from "@/ddc/domain/fulfillment";
import { dateText, days, statusText, useText } from "./presentation";

export function OrderProgress({
  data,
  summary,
  desktop = false,
}: {
  data: FulfillmentOrder;
  summary: ReturnType<typeof summarizeFulfillment>;
  desktop?: boolean;
}) {
  const t = useText();
  const { deliveryRequest, requirements } = data.customerOrder ?? {};
  const dispatched = data.shipments.length > 0;
  const firstDispatch = data.shipments.reduce<string | null>(
    (date, s) => (!date || s.shippedDate < date ? s.shippedDate : date),
    null,
  );
  const delivered = summary.deliveryStatus === "delivered";
  const hasPr =
    desktop && !["not_required", "unassessed"].includes(data.prStatus);
  const active = delivered ? 3 : dispatched ? 2 : 1;
  const preparingPr = hasPr && !dispatched && data.prStatus !== "received";
  const stages = [
    {
      label: t("รับออเดอร์", "Order received"),
      date: data.orderDate,
      icon: Check,
    },
    {
      label: dispatched
        ? t("เริ่มจัดส่ง", "First dispatch")
        : statusText("not_shipped", t),
      date: firstDispatch,
      icon: Package,
    },
    {
      label:
        summary.deliveryStatus === "partially_received" ||
        summary.deliveryStatus === "partially_shipped"
          ? statusText(summary.deliveryStatus, t)
          : t("กำลังขนส่ง", "In transit"),
      date: null,
      icon: Truck,
    },
    {
      label: statusText("delivered", t),
      date: summary.finalReceiptDate,
      icon: Package,
    },
  ];
  return (
    <section
      className="ff-panel ff-progress"
      aria-label={t("การส่งมอบ", "Delivery status")}
    >
      <ol className={hasPr ? "od-has-pr" : undefined}>
        {stages.map(({ label, date, icon }, i) => {
          const complete = delivered || i < active;
          const current = i === active && !preparingPr;
          const Icon = complete ? Check : icon;
          const item = (
            <li
              key={i}
              data-state={
                complete ? "complete" : current ? "current" : "pending"
              }
              aria-current={current ? "step" : undefined}
            >
              <span className="ff-stage-icon">
                <Icon aria-hidden="true" />
              </span>
              <span>{label}</span>
              {date && <time dateTime={date}>{dateText(date, t)}</time>}
            </li>
          );
          if (i !== 1 || !hasPr) return item;
          return [
            <li
              key="pr"
              data-state={
                data.prStatus === "received"
                  ? "complete"
                  : preparingPr
                    ? "current"
                    : "pending"
              }
              aria-current={preparingPr ? "step" : undefined}
            >
              <span className="ff-stage-icon">
                {data.prStatus === "received" ? (
                  <Check aria-hidden="true" />
                ) : (
                  <ShoppingCart aria-hidden="true" />
                )}
              </span>
              <span>{statusText(data.prStatus, t)}</span>
            </li>,
            item,
          ];
        })}
      </ol>
      <dl className={deliveryRequest ? "ff-with-request" : undefined}>
        <div>
          <dt>
            {desktop && <Clock3 aria-hidden="true" />}
            {delivered
              ? t("ใช้เวลาส่งมอบ", "Delivery time")
              : t("ผ่านมาแล้ว", "Elapsed")}
          </dt>
          <dd>{days(summary.elapsedDays, t)}</dd>
        </div>
        {deliveryRequest && (
          <div className="ff-request">
            <dt>
              {desktop && <CalendarDays aria-hidden="true" />}
              {t("ช่วงส่งที่แจ้ง", "Requested timing")}
            </dt>
            <dd>{deliveryRequest}</dd>
          </div>
        )}
        <div>
          <dt>
            {desktop && <CalendarCheck aria-hidden="true" />}
            {t("กำหนดตามสัญญา", "Promised arrival")}
          </dt>
          <dd
            className={
              summary.daysLate && !delivered ? "ff-overdue" : undefined
            }
          >
            {data.promisedDate
              ? dateText(data.promisedDate, t)
              : t("ยังไม่ยืนยัน", "Not confirmed")}
          </dd>
        </div>
        <div>
          <dt>
            {desktop && <Truck aria-hidden="true" />}
            {t("คาดว่าจะถึง (ETA)", "Estimated arrival (ETA)")}
          </dt>
          <dd>
            {data.etaDate
              ? dateText(data.etaDate, t)
              : t("รอประเมิน", "Not estimated")}
          </dd>
        </div>
      </dl>
      {requirements && (
        <p className="ff-order-requirements">
          <ClipboardList aria-hidden="true" />
          <span>
            <strong>
              {t("รายละเอียดที่ลูกค้าระบุ", "Customer requirements")}
            </strong>{" "}
            {requirements}
          </span>
        </p>
      )}
    </section>
  );
}
