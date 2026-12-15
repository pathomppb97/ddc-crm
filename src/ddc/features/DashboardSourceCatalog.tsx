import { useState } from "react";
import { Input } from "@/components/ui/input";
import type { SalesEvidenceCatalog } from "../domain/salesEvidence";
import { useDdcLocale } from "../ui/labels";

const groupLabels: Record<string, [string, string]> = {
  inputs: ["ไฟล์ต้นทาง", "Source workbooks"],
  forecast: ["ผลพยากรณ์", "Forecasts"],
  plan: ["แผนและเป้าหมาย", "Plans and targets"],
  datasets: ["ชุดข้อมูลวิเคราะห์", "Analysis datasets"],
  method: ["วิธีคำนวณและทะเบียนอ้างอิง", "Method and source registers"],
  reports: ["รายงานสำหรับผู้บริหาร", "Management reports"],
};

export function DashboardSourceCatalog({
  catalog,
}: {
  catalog: SalesEvidenceCatalog;
}) {
  const locale = useDdcLocale();
  const [search, setSearch] = useState("");
  const t = (th: string, en: string) => (locale === "th" ? th : en);
  const number = (value: number) =>
    value.toLocaleString(locale === "th" ? "th-TH" : "en-GB");
  const term = search.trim().toLowerCase();
  const files = catalog.files.filter(
    (file) =>
      file.relative.toLowerCase().includes(term) ||
      (groupLabels[file.group] ?? []).some((name) =>
        name.toLowerCase().includes(term),
      ),
  );
  return (
    <details className="rounded-lg border bg-card p-4">
      <summary className="cursor-pointer font-semibold">
        {t(
          "แหล่งข้อมูล แผนปี 2027 และข้อมูลที่ยังขาด",
          "Source files, 2027 plans and data gaps",
        )}
      </summary>
      <div className="mt-4 space-y-5 text-sm">
        <section className="space-y-2">
          <h3 className="font-semibold">
            {t(
              "ชุดแผน Agriculture ปี 2027",
              "2027 Agriculture planning package",
            )}
          </h3>
          <p>
            {t(
              `ฐานสำรวจ ${number(catalog.context.surveyAccounts)} บัญชี • แผนลูกค้า ${number(catalog.context.plannedCustomers)} บัญชี • เป้ายอดขายตามสถานการณ์ ${catalog.context.scenarioTargets.join(" / ")} บาท`,
              `${number(catalog.context.surveyAccounts)} surveyed accounts • ${number(catalog.context.plannedCustomers)} customer plans • Sales target scenarios (THB) ${catalog.context.scenarioTargets.join(" / ")}`,
            )}
          </p>
          <p>
            {t(
              "พยากรณ์ยอดขายเบื้องต้น (บาท)",
              "Preliminary sales forecast (THB)",
            )}{" "}
            · {t("ต่ำ", "Downside")}{" "}
            {number(catalog.context.forecastThb.downside)} · {t("ฐาน", "Base")}{" "}
            {number(catalog.context.forecastThb.base)} · {t("สูง", "Upside")}{" "}
            {number(catalog.context.forecastThb.upside)}
          </p>
          <p className="text-xs text-muted-foreground">
            {catalog.context.forecastStatus}
          </p>
        </section>
        <details className="border-t pt-3">
          <summary className="cursor-pointer font-medium">
            {t("ไฟล์อ้างอิงใน CRM", "Source files in CRM")} (
            {catalog.files.length})
          </summary>
          <label className="my-3 grid max-w-lg gap-1">
            {t("ค้นหาชื่อไฟล์หรือกลุ่มข้อมูล", "Search files or source group")}
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {!files.length && (
            <p>{t("ไม่พบไฟล์ตามคำค้น", "No matching files")}</p>
          )}
          <ul className="max-h-96 space-y-2 overflow-y-auto">
            {files.map((file) => (
              <li key={file.relative} className="border-t py-2">
                <a
                  className="break-all font-medium text-primary underline underline-offset-2"
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {file.relative}
                </a>
                <p className="text-xs text-muted-foreground">
                  {groupLabels[file.group]
                    ? t(...groupLabels[file.group])
                    : file.group}{" "}
                  · {number(file.bytes)} {t("ไบต์", "bytes")}
                  {file.rows !== null && (
                    <>
                      {" "}
                      · {number(file.rows)}{" "}
                      {t("แถวข้อมูล CSV", "CSV data rows")}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </details>
        <details className="border-t pt-3">
          <summary className="cursor-pointer font-medium">
            {t("ทะเบียนข้อมูลที่ยังขาดในเอกสารต้นทาง", "Documented data gaps")}{" "}
            ({catalog.gaps.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {catalog.gaps.map((gap) => (
              <li key={gap.id} className="rounded-md border p-3">
                <h4 className="font-medium">
                  {gap.id} · {gap.description}
                </h4>
                <p className="mt-1">{gap.impact}</p>
                <p className="mt-1">
                  {t("การดำเนินการตามทะเบียน", "Recorded action")} ·{" "}
                  {gap.action}
                </p>
                <p className="text-xs text-muted-foreground">
                  {gap.owner} · {gap.target}
                </p>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </details>
  );
}
