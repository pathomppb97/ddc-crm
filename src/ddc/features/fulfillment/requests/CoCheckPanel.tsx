import { useState } from "react";
import { fulfillmentRequest } from "../client";
import { useText } from "../presentation";
import type { RequestGroup } from "./groups";
import type { Queue, RequestRow } from "./types";

type Props = {
  group: RequestGroup;
  request: RequestRow;
  queue: Queue;
  reload: () => Promise<unknown>;
};

/** Sales Manager co-check: approve (opens the SO), return with a reason, or recheck ERP. */
export function CoCheckPanel({ group, request: r, queue, reload }: Props) {
  const t = useText();
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const production = r.body.environment === "production";
  const ready = production ? queue.productionEnabled : queue.enabled;
  async function send(action: "approve" | "reject" | "verify") {
    if (action === "reject" && !reason.trim()) {
      setMessage(t("กรุณาระบุเหตุผลที่ส่งกลับ", "Provide a reason for return"));
      return;
    }
    if (action === "approve") {
      const summary = group.lines
        .filter((l) => l.actual)
        .map(
          (l) => l.plan.data.item + " × " + l.actual + " " + l.plan.data.unit,
        )
        .join(", ");
      const ok = window.confirm(
        (production ? "D365 PRODUCTION · สร้างใบขายจริง · " : "D365 TEST · ") +
          group.customer +
          " · " +
          summary +
          " · " +
          r.body.receiptDate +
          " — " +
          t("อนุมัติและส่งเข้า ERP?", "Approve and send?"),
      );
      if (!ok) return;
    }
    setBusy(true);
    setMessage("");
    try {
      await fulfillmentRequest("/so-requests", {
        method: "POST",
        body: {
          action,
          id: r.id,
          environment: r.body.environment ?? "test",
          acknowledgement:
            action === "approve" && production
              ? "PRODUCTION:" + r.id
              : undefined,
          reason: reason.trim(),
        },
      });
      setMessage(t("อัปเดตคำร้องแล้ว", "Request updated"));
    } catch (e) {
      setMessage(String(e));
    } finally {
      await reload();
      setBusy(false);
    }
  }
  return (
    <section className="space-y-2 rounded-lg border p-3">
      <h3 className="font-semibold">
        Sales Manager · {t("ตรวจร่วม", "Co-check")}
      </h3>
      {r.status === "pending" ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1">
            {t("เหตุผลเมื่อส่งกลับ", "Reason for return")}
            <input
              className="block w-full rounded-md border bg-background p-2"
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="ff-outline"
            disabled={busy}
            onClick={() => void send("reject")}
          >
            {t("ส่งกลับ", "Return")}
          </button>
          <button
            type="button"
            className="ff-primary"
            disabled={busy || !ready}
            onClick={() => void send("approve")}
          >
            {production
              ? t(
                  "อนุมัติและเปิด SO จริง · PRODUCTION",
                  "Approve real PRODUCTION SO",
                )
              : t(
                  "อนุมัติและเปิด SO ใน D365 TEST",
                  "Approve and open SO in D365 TEST",
                )}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="ff-outline"
          disabled={busy || !ready}
          onClick={() => void send("verify")}
        >
          {t("ตรวจ ERP อีกครั้ง (อ่านเท่านั้น)", "Recheck ERP (read only)")}
        </button>
      )}
      {!queue.enabled && (
        <p>{t("ยังไม่ได้ตั้งค่า D365 Test", "D365 Test not configured")}</p>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
