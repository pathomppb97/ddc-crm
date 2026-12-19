import { useMemo } from "react";
import { useGetList } from "ra-core";
import { Link } from "react-router";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useDdcLocale } from "../../ui/labels";
import { activityDay } from "../field/fieldOverview";
import { thaiDate } from "./visitsLogic";

type Activity = {
  id: string | number;
  subject?: string;
  start_at: string;
  status?: string;
};

interface ActivityAgendaListProps {
  /** ISO timestamps; `to` is exclusive. */
  from: string;
  to: string;
  salesId?: unknown;
}

/** Agenda (list) view of activities grouped by day; used on mobile too. */
export const ActivityAgendaList = ({
  from,
  to,
  salesId,
}: ActivityAgendaListProps) => {
  const locale = useDdcLocale();
  const t = (th: string, en: string) => (locale === "th" ? th : en);
  const {
    data = [],
    isPending,
    isError,
  } = useGetList<Activity>("activities", {
    filter: {
      "start_at@gte": from,
      "start_at@lt": to,
      ...(salesId != null ? { sales_id: salesId } : {}),
    },
    pagination: { page: 1, perPage: 1000 },
    sort: { field: "start_at", order: "ASC" },
  });
  const days = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const a of data) {
      const k = activityDay(a.start_at);
      map.set(k, [...(map.get(k) ?? []), a]);
    }
    return [...map.entries()];
  }, [data]);

  const status = (s?: string) =>
    s === "completed"
      ? {
          Icon: CheckCircle2,
          label: t("เสร็จแล้ว", "Done"),
          cls: "text-green-700",
        }
      : s === "cancelled"
        ? {
            Icon: XCircle,
            label: t("ยกเลิก", "Cancelled"),
            cls: "text-muted-foreground",
          }
        : {
            Icon: Circle,
            label: t("นัดหมาย", "Planned"),
            cls: "text-blue-700",
          };

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        {isError ? (
          <p role="alert" className="text-sm text-destructive">
            {t("โหลดกิจกรรมไม่สำเร็จ", "Could not load activities.")}
          </p>
        ) : isPending ? (
          <p className="text-sm text-muted-foreground">
            {t("กำลังโหลดกิจกรรม…", "Loading activities…")}
          </p>
        ) : days.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("ไม่มีกิจกรรมในช่วงนี้", "No activities in this period")}
          </p>
        ) : null}
        {days.map(([k, list]) => (
          <section key={k}>
            <h3 className="mb-1 text-sm font-semibold">{thaiDate(k)}</h3>
            <ul className="space-y-1">
              {list.map((a) => {
                const { Icon, label, cls } = status(a.status);
                return (
                  <li key={String(a.id)}>
                    <Link
                      to={`/activities/${a.id}/show`}
                      className="flex min-h-11 items-center gap-2 rounded border px-2 text-sm"
                    >
                      <span className="tabular-nums">
                        {new Date(a.start_at).toLocaleTimeString("th-TH", {
                          timeZone: "Asia/Bangkok",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {a.subject || t("ดูกิจกรรม", "View activity")}
                      </span>
                      <span
                        className={`flex items-center gap-1 text-xs ${cls}`}
                      >
                        <Icon className="size-3.5" />
                        {label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
};
