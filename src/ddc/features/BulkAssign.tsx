import { useContext, useRef, useState } from "react";
import {
  DataProviderContext,
  useNotify,
  useRefresh,
  type RaRecord,
} from "ra-core";
import { Button } from "@/components/ui/button";
import {
  canOwnFollowUp,
  staffLabel,
  type Employee,
} from "./followUpAssignment";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";
import { useDdcLocale } from "../ui/labels";
import { validDay } from "../domain/followUp";

export function BulkAssign({
  resource,
  rows,
  staff,
  done,
}: {
  resource: "companies" | "action_items";
  rows: RaRecord[];
  staff: Employee[];
  done: () => void;
}) {
  const provider = useContext(DataProviderContext),
    refresh = useRefresh(),
    notify = useNotify();
  const th = useDdcLocale() === "th",
    t = (a: string, b: string) => (th ? a : b);
  const [employee, setEmployee] = useState(""),
    [due, setDue] = useState(""),
    [preview, setPreview] = useState(false),
    [saving, setSaving] = useState(false);
  const locked = useRef(false);
  const target = staff.find(
    (s) => String(s.id) === employee && canOwnFollowUp(s),
  );
  const tasks = resource === "action_items";
  const save = async () => {
    if (!provider || !target || !preview || !rows.length || locked.current)
      return;
    locked.current = true;
    setSaving(true);
    try {
      const stale = t(
        "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่และตรวจรายชื่ออีกครั้ง",
        "Records changed. Reload and review the selection.",
      );
      if ((await provider.refreshWorkspace(false, true)) !== "current")
        throw Error(stale);
      await saveWorkspaceChanges(
        provider,
        async (tx) => {
          const { data: current } = await tx.getOne<Employee>("sales", {
            id: target.id,
          });
          if (!canOwnFollowUp(current) || current.username !== target.username)
            throw Error(stale);
          for (const row of rows) {
            const { data: now } = await tx.getOne(resource, { id: row.id });
            if (
              [
                "sales_id",
                "company_id",
                "name",
                "status",
                "due_date",
                "description",
              ].some((k) => now[k] !== row[k])
            )
              throw Error(stale);
            const patch = {
              sales_id: target.id,
              ...(tasks && !validDay(row.due_date) && due
                ? { due_date: due }
                : {}),
            };
            if (String(row.sales_id) !== employee || patch.due_date)
              await tx.update(resource, {
                id: row.id,
                previousData: now,
                data: patch,
              });
          }
        },
        true,
      );
      refresh();
      done();
      notify(t("มอบหมายเรียบร้อย", "Assignment saved"), { type: "success" });
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e), { type: "warning" });
    } finally {
      locked.current = false;
      setSaving(false);
      setPreview(false);
    }
  };
  return (
    <fieldset
      disabled={saving}
      className="grid min-w-0 gap-3 rounded-xl border bg-muted/40 p-3"
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0">
          {t("มอบหมายให้", "Assign to")} ({rows.length})
          <select
            disabled={preview}
            className="block h-10 max-w-full rounded-md border bg-background px-2"
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          >
            <option value="">—</option>
            {staff
              .filter((s) => canOwnFollowUp(s))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {staffLabel(s)}
                </option>
              ))}
          </select>
        </label>
        {tasks && (
          <label>
            {t("เติมเฉพาะวันที่ขาด", "Fill missing dates only")}
            <input
              disabled={preview}
              className="block h-10 rounded-md border bg-background px-2"
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </label>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={!target || !rows.length}
          onClick={() => setPreview(!preview)}
        >
          {preview
            ? t("กลับไปเลือก", "Back")
            : t("ตรวจรายชื่อ", "Preview selection")}
        </Button>
      </div>
      {preview && target && (
        <>
          <ul className="max-h-56 overflow-auto">
            {rows.map((r) => (
              <li className="break-words border-t py-2" key={r.id}>
                #{r.id} {r.name || r.description} ·{" "}
                {staff.find((s) => s.id === r.sales_id)?.username || "—"} →{" "}
                {staffLabel(target)} {tasks && (r.due_date || due || "—")}
              </li>
            ))}
          </ul>
          <Button type="button" onClick={() => void save()}>
            {t("ยืนยันมอบหมาย", "Confirm assignment")} ({rows.length})
          </Button>
        </>
      )}
    </fieldset>
  );
}
