import { useMemo, useState } from "react";
import { useGetIdentity } from "ra-core";
import { Link } from "react-router";
import { AlertTriangle, CalendarClock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDdcLocale } from "../../ui/labels";
import { useBangkokDate, useOpenTasks } from "../useFollowUps";
import {
  followUpBuckets,
  thaiDate,
  type FollowUp,
  type FollowUpTab,
} from "./visitsLogic";

const TABS: { id: FollowUpTab; th: string; en: string; icon: typeof User }[] = [
  { id: "mine", th: "ของฉัน", en: "Mine", icon: User },
  { id: "overdue", th: "เกินกำหนด", en: "Overdue", icon: AlertTriangle },
  { id: "week", th: "สัปดาห์นี้", en: "This week", icon: CalendarClock },
];

/** Customer follow-ups (action items) split into mine / overdue / this week. */
export const FollowUpsPanel = () => {
  const locale = useDdcLocale();
  const t = (th: string, en: string) => (locale === "th" ? th : en);
  const { identity } = useGetIdentity();
  const [tab, setTab] = useState<FollowUpTab>("overdue");
  const { data = [], isPending, isError } = useOpenTasks();
  const todayKey = useBangkokDate();
  const buckets = useMemo(
    () => followUpBuckets(data as FollowUp[], identity?.id, todayKey),
    [data, identity?.id, todayKey],
  );
  const items = buckets[tab];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          {t("งานติดตามลูกค้า", "Customer follow-ups")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div role="tablist" className="mb-2 flex flex-wrap gap-1.5">
          {TABS.map(({ id, th, en, icon: Icon }) => (
            <Button
              key={id}
              role="tab"
              aria-selected={tab === id}
              type="button"
              size="sm"
              variant={tab === id ? "secondary" : "ghost"}
              className="min-h-11 gap-1 px-2 text-sm"
              onClick={() => setTab(id)}
            >
              <Icon className="size-4" />
              {t(th, en)}
              <span
                data-testid={`badge-${id}`}
                className={`rounded-full px-1.5 text-xs tabular-nums ${id === "overdue" && buckets.overdue.length > 0 ? "bg-red-600 text-white" : "bg-muted"}`}
              >
                {buckets[id].length}
              </span>
            </Button>
          ))}
        </div>
        <ul className="max-h-80 space-y-1 overflow-auto text-sm">
          {items.map((item) => {
            const late = !!item.due_date && item.due_date < todayKey;
            return (
              <li key={String(item.id)} className="flex gap-2">
                <Link
                  to={`/action_items/${item.id}/show`}
                  className={`shrink-0 underline ${late ? "text-red-700 dark:text-red-300" : ""}`}
                >
                  {late ? (
                    <AlertTriangle className="mr-1 inline size-3" />
                  ) : null}
                  {item.due_date
                    ? thaiDate(item.due_date)
                    : t("ไม่มีกำหนด", "No due date")}
                </Link>
                <span className="min-w-0 truncate">
                  {String(item.title ?? item.description ?? "")}
                </span>
              </li>
            );
          })}
          {isError ? (
            <li role="alert" className="text-destructive">
              {t("โหลดงานติดตามไม่สำเร็จ", "Unable to load follow-ups.")}
            </li>
          ) : isPending ? (
            <li className="text-muted-foreground">
              {t("กำลังโหลด…", "Loading…")}
            </li>
          ) : items.length === 0 ? (
            <li className="text-muted-foreground">
              {t("ไม่มีรายการ", "No items")}
            </li>
          ) : null}
        </ul>
      </CardContent>
    </Card>
  );
};
