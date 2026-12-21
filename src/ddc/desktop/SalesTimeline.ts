type Milestone = {
  id?: string | number;
  status?: string;
  planned_date?: string;
  actual_date?: string;
};

export function milestoneProgress(tasks: Milestone[]) {
  const active = tasks.filter((task) => task.status !== "cancelled");
  const complete = active.filter((task) => task.status === "done").length;
  return active.length ? Math.round((complete / active.length) * 100) : null;
}

function monthIndex(value?: string) {
  const found = /^(\d{4})-(0[1-9]|1[0-2])(?:-|$)/.exec(value || "");
  return found ? Number(found[1]) * 12 + Number(found[2]) - 1 : null;
}

export function milestoneAxis(tasks: Milestone[], locale: string) {
  const rows = tasks.map((task) => ({
    plan: monthIndex(task.planned_date),
    actual: monthIndex(task.actual_date),
  }));
  const months = rows
    .flatMap((row) => [row.plan, row.actual])
    .filter((v): v is number => v !== null);
  if (!months.length) return { labels: [], points: rows };
  const first = Math.min(...months);
  const count = Math.max(...months) - first + 1;
  const step = count > 12 ? Math.ceil(count / 12) : 1;
  const month = new Intl.DateTimeFormat(locale, {
    timeZone: "Asia/Bangkok",
    month: "short",
    year: "2-digit",
  });
  const label = (value: number) =>
    month.format(new Date(Date.UTC(Math.floor(value / 12), value % 12, 1)));
  const labels = Array.from({ length: Math.ceil(count / step) }, (_, index) => {
    const left = first + index * step;
    return step === 1
      ? label(left)
      : label(left) +
          " – " +
          label(Math.min(left + step - 1, first + count - 1));
  });
  const offset = (value: number | null) =>
    value == null ? null : Math.floor((value - first) / step);
  return {
    labels,
    points: rows.map((row) => ({
      plan: offset(row.plan),
      actual: offset(row.actual),
    })),
  };
}
