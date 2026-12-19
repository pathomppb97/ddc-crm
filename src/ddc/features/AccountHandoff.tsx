import { useContext, useRef, useState } from "react";
import {
  DataProviderContext,
  useNotify,
  useRefresh,
  type RaRecord,
} from "ra-core";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../ui/labels";
import { useRows } from "./useFollowUps";
import {
  canOwnFollowUp,
  staffLabel,
  type Employee,
  type FollowUp,
} from "./followUpAssignment";
import { saveWorkspaceChanges } from "../providers/workspaceTransaction";

export function AccountHandoff({
  companies,
  staff,
  tasks,
}: {
  companies: RaRecord[];
  staff: Employee[];
  tasks: FollowUp[];
}) {
  const th = useDdcLocale() === "th",
    t = (a: string, b: string) => (th ? a : b);
  const provider = useContext(DataProviderContext),
    notify = useNotify(),
    refresh = useRefresh();
  const deals = useRows("deals"),
    stages = useRows("pipeline_stages"),
    quotes = useRows("quotations");
  const [companyId, pick] = useState(""),
    [owner, assign] = useState(""),
    [selected, choose] = useState<string[]>([]);
  const locked = useRef(false);
  const [saving, setSaving] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(true);
  const company = companies.find((c) => String(c.id) === companyId);
  const eligible = staff.filter((s) => canOwnFollowUp(s));
  const target = eligible.find((s) => String(s.id) === owner);
  const active = new Set(
    staff.filter((s) => s.disabled === false).map((s) => String(s.id)),
  );
  const label = (id: unknown) => {
    const s = staff.find((x) => String(x.id) === String(id));
    return s && active.has(String(id))
      ? staffLabel(s)
      : t("ไม่มีบัญชีที่ใช้งาน", "No active account");
  };
  const accounts = companies.filter(
    (c) => !onlyMissing || !active.has(String(c.sales_id)),
  );
  const rows = [
    ...tasks.map((row) => ({
      resource: "action_items",
      row,
      title: row.description,
      editable: true,
    })),
    ...(deals.data ?? [])
      .filter((d) => !d.archived_at && !d.closed_at)
      .map((row) => ({
        resource: "deals",
        row,
        title: row.name,
        editable: stages.data?.some(
          (s) =>
            s.pipeline_id === row.pipeline_id &&
            s.code === row.stage &&
            s.stage_type === "open",
        ),
      })),
    ...(quotes.data ?? [])
      .filter((q) => !["superseded", "cancelled", "expired"].includes(q.status))
      .map((row) => ({
        resource: "quotations",
        row,
        title: row.quotation_no + " R" + row.revision + " · " + row.status,
        editable: ["draft", "rejected"].includes(row.status),
      })),
  ].filter((r) => String(r.row.company_id) === companyId);
  const reset = () => {
    pick("");
    assign("");
    choose([]);
  };
  const save = async () => {
    if (!company || !target || !provider || locked.current) return;
    locked.current = true;
    setSaving(true);
    try {
      if ((await provider.refreshWorkspace(false, true)) !== "current")
        throw Error(t("กรุณาโหลดข้อมูลล่าสุด", "Refresh before assigning"));
      await saveWorkspaceChanges(
        provider,
        async (tx) => {
          const changes = [
            { resource: "companies", row: company },
            ...rows.filter(
              (r) =>
                r.editable && selected.includes(r.resource + "/" + r.row.id),
            ),
          ];
          for (const { resource, row } of changes) {
            const { data: current } = await tx.getOne(resource, { id: row.id });
            if (
              [
                "sales_id",
                "company_id",
                "status",
                "stage",
                "updated_at",
                "description",
                "name",
                "due_date",
              ].some((k) => current[k] !== row[k])
            )
              throw Error(
                t(
                  "รายการเปลี่ยนแล้ว กรุณาตรวจใหม่",
                  "Record changed. Review again.",
                ),
              );
            if (String(row.sales_id) !== owner)
              await tx.update(resource, {
                id: row.id,
                previousData: current,
                data: { sales_id: target.id },
              });
          }
        },
        true,
      );
      reset();
      refresh();
      notify(t("บันทึกผู้ดูแลแล้ว", "Ownership updated"), { type: "success" });
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e), { type: "warning" });
    } finally {
      setSaving(false);
      locked.current = false;
    }
  };
  const control = "block w-full min-w-0 rounded-lg border bg-background p-2";
  return (
    <details className="rounded-lg border p-3">
      <summary className="cursor-pointer font-semibold">
        {t("ตรวจและโอนผู้ดูแลลูกค้า", "Review and transfer accounts")} ·{" "}
        {companies.filter((c) => !active.has(String(c.sales_id))).length}{" "}
        {t("รายไม่มีผู้ดูแลที่ใช้งาน", "without active owners")}
      </summary>
      <fieldset disabled={saving} className="mt-3 grid min-w-0 gap-3">
        <label>
          <input
            type="checkbox"
            checked={onlyMissing}
            onChange={(e) => {
              reset();
              setOnlyMissing(e.target.checked);
            }}
          />{" "}
          {t(
            "เฉพาะลูกค้าที่ขาดผู้ดูแล",
            "Only customers without active owners",
          )}
        </label>
        <label>
          {t("เลือกลูกค้าเพื่อโอน", "Select account to transfer")}
          <select
            className={control}
            value={companyId}
            onChange={(e) => {
              reset();
              pick(e.target.value);
            }}
          >
            <option value="">—</option>
            {accounts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.customer_code} · {c.name}
              </option>
            ))}
          </select>
        </label>
        {company && (
          <>
            <p>
              {company.name} · {label(company.sales_id)}
            </p>
            <p>
              {t(
                "เลือกงานที่จะโอนด้วย รายการที่ล็อกจะคงผู้ดูแลเดิม",
                "Select additional records to transfer. Locked records retain their owners.",
              )}
            </p>
            {rows.map(({ resource, row, title, editable }) => {
              const key = resource + "/" + row.id;
              return (
                <div key={key} className="flex items-start gap-2">
                  <input
                    aria-label={String(title)}
                    type="checkbox"
                    checked={selected.includes(key)}
                    disabled={!editable}
                    onChange={(e) =>
                      choose(
                        e.target.checked
                          ? [...selected, key]
                          : selected.filter((k) => k !== key),
                      )
                    }
                  />
                  <Link
                    className="break-words underline"
                    to={"/" + key + "/show"}
                  >
                    {title} · {label(row.sales_id)}
                  </Link>
                </div>
              );
            })}
            <label>
              {t("ผู้ดูแลใหม่", "New owner")}
              <select
                className={control}
                value={owner}
                onChange={(e) => assign(e.target.value)}
              >
                <option value="">—</option>
                {eligible.map((s) => (
                  <option key={s.id} value={s.id}>
                    {staffLabel(s)}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              disabled={
                !target ||
                !deals.data ||
                !quotes.data ||
                !stages.data ||
                (String(company.sales_id) === owner && !selected.length)
              }
              onClick={() => void save()}
            >
              {t(
                "ยืนยันโอนลูกค้าและรายการที่เลือก",
                "Confirm account transfer",
              )}{" "}
              ({selected.length})
            </Button>
          </>
        )}
      </fieldset>
    </details>
  );
}
