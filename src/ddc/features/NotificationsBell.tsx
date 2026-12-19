import { useState } from "react";
import { useOpenTasks, useBangkokDate } from "./useFollowUps";
import { overdueTasks } from "../domain/followUp";
import {
  useGetIdentity,
  useGetList,
  useTranslate,
  useUpdateMany,
} from "ra-core";
import { Link } from "react-router";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDdcLocale } from "../ui/labels";

/**
 * In-app notifications (approval requests and decisions) plus the user's
 * overdue follow-ups, refreshed every minute.
 */
export const NotificationsBell = () => {
  const [open, setOpen] = useState(false);
  const translate = useTranslate();
  const locale = useDdcLocale();
  const { identity } = useGetIdentity();
  const [updateMany] = useUpdateMany();
  const enabled = identity?.id != null;
  const { data: notifications = [], refetch } = useGetList(
    "notifications",
    {
      filter: { recipient_sales_id: identity?.id, "read_at@is": null },
      pagination: { page: 1, perPage: Number.MAX_SAFE_INTEGER },
      sort: { field: "created_at", order: "DESC" },
    },
    { enabled, refetchInterval: 60_000 },
  );
  const today = useBangkokDate();
  const tasks = useOpenTasks(enabled);
  const overdue = enabled
    ? overdueTasks(tasks.data ?? [], identity?.id, today).length
    : 0;
  const count = notifications.length + overdue;
  const markAllRead = () =>
    updateMany(
      "notifications",
      {
        ids: notifications.map((n) => n.id),
        data: { read_at: new Date().toISOString() },
      },
      { onSuccess: () => refetch() },
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={translate("ddc.notifications.title")}
          >
            <Bell className="size-5" />
            {count > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">
                {count}
              </span>
            ) : null}
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80 max-w-[95vw]">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">
            {translate("ddc.notifications.title")}
          </p>
          {notifications.length ? (
            <Button size="sm" variant="ghost" onClick={markAllRead}>
              {translate("ddc.notifications.mark_all_read")}
            </Button>
          ) : null}
        </div>
        <ul className="max-h-96 space-y-2 overflow-auto text-sm">
          {overdue > 0 ? (
            <li>
              <Link
                to="/calendar?view=overdue"
                onClick={() => setOpen(false)}
                className="text-red-700 underline dark:text-red-300"
              >
                {translate("ddc.notifications.overdue", { count: overdue })}
              </Link>
            </li>
          ) : null}
          {notifications.length > 0 && (
            <li className="font-semibold">
              {locale === "th" ? "การอนุมัติ" : "Approvals"} (
              {notifications.length})
            </li>
          )}
          {notifications.map((n) => (
            <li key={n.id} className="border-l-2 border-sky-500 pl-2">
              <Link
                to={
                  n.entity_type ? `/${n.entity_type}/${n.entity_id}/show` : "#"
                }
                onClick={() => setOpen(false)}
                className="font-medium underline-offset-2 hover:underline"
              >
                {translate(`ddc.notifications.kind.${n.kind}`, { _: n.title })}
              </Link>
              <div className="text-xs text-muted-foreground">
                {n.body} ·{" "}
                {new Date(n.created_at).toLocaleString(
                  locale === "th" ? "th-TH" : "en-GB",
                  {
                    timeZone: "Asia/Bangkok",
                    dateStyle: "short",
                    timeStyle: "short",
                  },
                )}
              </div>
            </li>
          ))}
          {count === 0 ? (
            <li className="text-muted-foreground">
              {translate("ddc.notifications.none")}
            </li>
          ) : null}
        </ul>
      </PopoverContent>
    </Popover>
  );
};
