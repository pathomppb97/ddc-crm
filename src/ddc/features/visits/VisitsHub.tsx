import { useDesktop } from "../../desktop/useDesktop";
import { WeeklySchedule } from "../../desktop/DailyDesk";
import { useSearchParams } from "react-router";
import { CalendarDays, History, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../../ui/labels";
import { ActivityCalendar } from "../ActivityCalendar";
import { VisitTimelinePage } from "../field/VisitTimelinePage";
import { ActivityAgendaList } from "./ActivityAgendaList";
import { FollowUpsPanel } from "./FollowUpsPanel";
import { shiftDate, startOfDay } from "../field/fieldOverview";
import { useBangkokDate } from "../useFollowUps";
import { parseView, VISITS_MODE_PARAM, type VisitsView } from "./visitsLogic";

export { VISITS_ROUTES } from "./visitsLogic";

const VIEWS: { id: VisitsView; th: string; en: string; icon: typeof List }[] = [
  { id: "calendar", th: "ปฏิทิน", en: "Calendar", icon: CalendarDays },
  { id: "list", th: "รายการ", en: "List", icon: List },
  { id: "timeline", th: "ไทม์ไลน์", en: "Timeline", icon: History },
];

interface VisitsHubProps {
  defaultView?: VisitsView;
}

/** Visits hub: one page with calendar / list / timeline views (?mode=). */
export const VisitsHub = ({ defaultView = "calendar" }: VisitsHubProps) => {
  const locale = useDdcLocale();
  const [params, setParams] = useSearchParams();
  const view = parseView(params.get(VISITS_MODE_PARAM), defaultView);
  const desktop = useDesktop();
  const today = useBangkokDate();
  const from = startOfDay(shiftDate(today, -7));
  const to = startOfDay(shiftDate(today, 31));

  if (
    desktop &&
    view === "calendar" &&
    !params.has("view") &&
    params.get("period") !== "month"
  )
    return <WeeklySchedule today={today} />;
  return (
    <div className="py-2">
      <div
        role="tablist"
        aria-label={locale === "th" ? "มุมมองการเข้าพบ" : "Visit views"}
        className="flex flex-wrap gap-1.5"
      >
        {desktop && (
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => setParams({ mode: "calendar" })}
          >
            {locale === "th" ? "สัปดาห์" : "Week"}
          </Button>
        )}
        {VIEWS.map(({ id, th, en, icon: Icon }) => (
          <Button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            variant={view === id ? "secondary" : "ghost"}
            className="min-h-11 gap-1.5"
            onClick={() => {
              const next = new URLSearchParams(params);
              next.set(VISITS_MODE_PARAM, id);
              if (desktop && id === "calendar") next.set("period", "month");
              // Calendar sales queues (?view=) only apply to the calendar view.
              if (id !== "calendar") next.delete("view");
              setParams(next, { replace: true });
            }}
          >
            <Icon className="size-4" />
            {desktop && id === "calendar"
              ? locale === "th"
                ? "เดือน"
                : "Month"
              : locale === "th"
                ? th
                : en}
          </Button>
        ))}
      </div>
      {view === "calendar" ? <ActivityCalendar /> : null}
      {view === "list" ? (
        <div className="grid gap-4 py-4 xl:grid-cols-[1fr_320px]">
          <ActivityAgendaList from={from} to={to} />
          <FollowUpsPanel />
        </div>
      ) : null}
      {view === "timeline" ? <VisitTimelinePage /> : null}
    </div>
  );
};

VisitsHub.path = "/calendar";
