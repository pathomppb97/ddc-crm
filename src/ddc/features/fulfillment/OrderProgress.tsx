import { Check, ClipboardList, Package, Truck } from "lucide-react";
import type {
  FulfillmentOrder,
  summarizeFulfillment,
} from "@/ddc/domain/fulfillment";
import { dateText, days, statusText, useText } from "./presentation";

export function OrderProgress({
  data,
  summary,
}: {
  data: FulfillmentOrder;
  summary: ReturnType<typeof summarizeFulfillment>;
}) {
  const t = useText();
  const { deliveryRequest, requirements } = data.customerOrder ?? {};
  const dispatched = data.shipments.length > 0;
  const firstDispatch = data.shipments.reduce<string | null>(
    (date, s) => (!date || s.shippedDate < date ? s.shippedDate : date),
    null,
  );
  const delivered = summary.deliveryStatus === "delivered";
  const active = delivered ? 3 : dispatched ? 2 : 1;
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
      <ol>
        {stages.map(({ label, date, icon }, i) => {
          const complete = delivered || i < active;
          const Icon = complete ? Check : icon;
          return (
            <li
              key={i}
              data-state={
                complete ? "complete" : i === active ? "current" : "pending"
              }
              aria-current={i === active ? "step" : undefined}
            >
              <span className="ff-stage-icon">
                <Icon aria-hidden="true" />
              </span>
              <span>{label}</span>
              {date && <time dateTime={date}>{dateText(date, t)}</time>}
            </li>
          );
        })}
      </ol>
      <dl className={deliveryRequest ? "ff-with-request" : undefined}>
        <div>
          <dt>
            {delivered
              ? t("ใช้เวลาส่งมอบ", "Delivery time")
              : t("ผ่านมาแล้ว", "Elapsed")}
          </dt>
          <dd>{days(summary.elapsedDays, t)}</dd>
        </div>
        {deliveryRequest && (
          <div className="ff-request">
            <dt>{t("ช่วงส่งที่แจ้ง", "Requested timing")}</dt>
            <dd>{deliveryRequest}</dd>
          </div>
        )}
        <div>
          <dt>{t("กำหนดตามสัญญา", "Promised arrival")}</dt>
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
          <dt>{t("คาดว่าจะถึง (ETA)", "Estimated arrival (ETA)")}</dt>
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
