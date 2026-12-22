import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fulfillmentRequest } from "../client";
import { useText } from "../presentation";
import type { RequestGroup } from "./groups";
import { fmt, stageLabel } from "./stage";
import { ActionButton } from "./ui";

type Props = {
  group: RequestGroup;
  close: () => void;
  deleted: () => void;
  reload: () => Promise<unknown>;
};

/** Super Admin confirmation: removes the request from CRM only, never from D365. */
export function DeleteRequestDialog({ group, close, deleted, reload }: Props) {
  const t = useText();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const r = group.request;
  const so = r?.erp_so ?? r?.erp_header;
  const env = r?.body.environment === "production" ? "PRODUCTION" : "TEST";
  async function remove() {
    setBusy(true);
    setMessage("");
    try {
      await fulfillmentRequest("/so-requests", {
        method: "POST",
        body: { action: "delete", forecastIds: group.plans.map((p) => p.id) },
      });
      deleted();
      await reload();
    } catch (e) {
      setMessage(String(e));
      setBusy(false);
      await reload();
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {t("ลบคำขอเปิด SO นี้?", "Delete this SO request?")}
          </DialogTitle>
          <DialogDescription>
            {group.customer} · {stageLabel(group.stage, t)} ·{" "}
            {group.lines
              .map(
                (l) =>
                  `${l.plan.data.item || "Pending ID"} × ${fmt(l.actual ?? l.forecast)} ${l.plan.data.unit}`,
              )
              .join(", ")}
          </DialogDescription>
        </DialogHeader>
        <p>
          {t(
            "คำขอและ Forecast ของคำขอนี้จะหายจากทุกหน้าจอของ CRM กู้คืนจากหน้าจอไม่ได้ ระบบบันทึกว่าใครลบและเมื่อไร",
            "The request and its forecasts leave every CRM screen and cannot be restored here. Who deleted it and when is recorded.",
          )}
        </p>
        {(so || group.stage === "verify") && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 font-semibold text-amber-950">
            {so
              ? t(
                  `ลบเฉพาะใน CRM เท่านั้น ใบสั่งขาย ${so} ใน D365 ${env} ยังอยู่และไม่ถูกแก้ไข ถ้าต้องยกเลิกใบสั่งขายให้ทำใน D365`,
                  `CRM only: sales order ${so} in D365 stays unchanged (${env}). Cancel it in D365 if needed.`,
                )
              : t(
                  `ผลจาก D365 ${env} ยังไม่ได้ตรวจ ใบสั่งขายอาจถูกสร้างแล้ว การลบนี้ไม่แตะ D365 โปรดตรวจใน D365 ก่อนลบ`,
                  `The D365 ${env} result is unverified and an order may exist. Deleting does not touch D365; check there first.`,
                )}
          </p>
        )}
        {message && (
          <p role="alert" className="font-medium text-destructive">
            {message}
          </p>
        )}
        <DialogFooter>
          <ActionButton disabled={busy} onClick={close}>
            {t("ยกเลิก", "Cancel")}
          </ActionButton>
          <ActionButton
            tone="destructive"
            disabled={busy}
            onClick={() => void remove()}
          >
            <Trash2 aria-hidden="true" />
            {t("ลบออกจาก CRM", "Delete from CRM")}
          </ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
