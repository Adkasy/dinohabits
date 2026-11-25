export type Metric = "check" | "count" | "duration";
export type Schedule = "daily" | "days" | "weekly";
export const HABIT_ICON_IDS = [
  "learn",
  "run",
  "book",
  "water",
  "health",
  "focus",
  "workout",
  "sleep",
  "write",
  "mindful",
  "food",
  "content",
  "music",
  "sun",
] as const;
export const HABIT_COLORS = [
  "lime",
  "blue",
  "orange",
  "purple",
  "teal",
  "pink",
  "red",
  "gold",
] as const;
export type HabitIcon = (typeof HABIT_ICON_IDS)[number];
export type Color = (typeof HABIT_COLORS)[number];
export interface HabitConfig {
  name: string;
  icon: HabitIcon;
  color: Color;
  metric: Metric;
  unit: string;
  target: number;
  schedule: Schedule;
  days: number[];
  times_per_week: number;
}
export interface HabitVersion extends HabitConfig {
  from: string;
}
export interface Habit extends HabitConfig {
  id: string;
  created_on: string;
  starts_on?: string;
  archived_on: string | null;
  history: HabitVersion[];
  user_id: string | null;
  inactive_periods?: { from: string; until: string | null }[];
}
export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  value: number;
  target: number;
  metric: Metric;
  unit: string;
  user_id: string | null;
}
export interface Task {
  id: string;
  title: string;
  date: string;
  completed_at: string | null;
  deleted_at: string | null;
  user_id: string | null;
}
export interface AppData {
  habits: Habit[];
  logs: HabitLog[];
  tasks: Task[];
}
export const TIMEZONE = "Asia/Jakarta";
export const XP_PER_COMPLETION = 20;
export const EMPTY_DATA: AppData = { habits: [], logs: [], tasks: [] };

export function isCalendarDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value
  );
}

export function today(now = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return `${p.find((x) => x.type === "year")!.value}-${p.find((x) => x.type === "month")!.value}-${p.find((x) => x.type === "day")!.value}`;
}
export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}
export function weekStart(date: string): string {
  return shiftDate(date, -((dayOfWeek(date) + 6) % 7));
}
export function dateLabel(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  },
): string {
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}
export function dateRange(start: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftDate(start, i));
}
export function configOn(habit: Habit, date: string): HabitConfig {
  const versions = habit.history
    .filter((v) => v.from <= date)
    .sort((a, b) => b.from.localeCompare(a.from));
  return versions[0] ?? habit;
}
export function habitStart(habit: Habit): string {
  return habit.starts_on ?? habit.created_on;
}
export function activeOn(habit: Habit, date: string): boolean {
  return (
    habitStart(habit) <= date &&
    (!habit.archived_on || habit.archived_on > date) &&
    !(habit.inactive_periods ?? []).some(
      (p) => p.from <= date && (!p.until || p.until > date),
    )
  );
}
export function scheduledOn(habit: Habit, date: string): boolean {
  if (!activeOn(habit, date)) return false;
  const c = configOn(habit, date);
  return c.schedule !== "days" || c.days.includes(dayOfWeek(date));
}
export function isComplete(log: HabitLog | undefined): boolean {
  return !!log && log.value >= log.target;
}
export function logFor(
  logs: HabitLog[],
  habitId: string,
  date: string,
): HabitLog | undefined {
  return logs.find((l) => l.habit_id === habitId && l.date === date);
}
export function weeklyCount(habitId: string, logs: HabitLog[], date: string): number {
  const start = weekStart(date),
    end = shiftDate(start, 6);
  return logs.filter(
    (l) => l.habit_id === habitId && l.date >= start && l.date <= end && isComplete(l),
  ).length;
}
export function scheduleLabel(habit: HabitConfig): string {
  if (habit.schedule === "daily") return "Every day";
  if (habit.schedule === "weekly") return `${habit.times_per_week}× / week`;
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((d) => habit.days.includes(d))
    .map((d) => names[d])
    .join(", ");
}
export function targetLabel(habit: HabitConfig): string {
  return habit.metric === "check" ? "1 check-in" : `${habit.target} ${habit.unit}`;
}
export function xpTotal(logs: HabitLog[]): number {
  return logs.filter(isComplete).length * XP_PER_COMPLETION;
}
export function petProgress(xp: number) {
  const level = Math.floor(xp / 100) + 1;
  const stage = level < 2 ? 0 : level < 5 ? 1 : level < 10 ? 2 : 3;
  return {
    level,
    stage,
    current: xp % 100,
    next: 100 - (xp % 100),
    names: ["Little egg", "Baby dino", "Growing dino", "Mighty dino"] as const,
  };
}
export function weeklyProgress(data: AppData, date: string) {
  const start = weekStart(date);
  const dates = dateRange(start, 7);
  const habits = [];
  for (const h of data.habits) {
    const active = dates.filter((d) => scheduledOn(h, d));
    if (!active.length) continue;
    const c = configOn(h, active[active.length - 1]);
    const count = active.filter((d) => isComplete(logFor(data.logs, h.id, d))).length;
    const planned =
      c.schedule === "weekly" ? Math.min(c.times_per_week, active.length) : active.length;
    habits.push({ id: h.id, name: c.name, planned, completed: Math.min(count, planned) });
  }
  const planned = habits.reduce((sum, habit) => sum + habit.planned, 0);
  const completed = habits.reduce((sum, habit) => sum + habit.completed, 0);
  return {
    start,
    end: dates[6],
    habits,
    total: {
      planned,
      completed,
      percent: planned ? Math.round((completed / planned) * 100) : 0,
    },
  };
}

export function weeklyStats(data: AppData, date: string) {
  return weeklyProgress(data, date).total;
}
export function dayStats(data: AppData, date: string) {
  const habits = data.habits.filter((h) => scheduledOn(h, date));
  return {
    planned: habits.length,
    completed: habits.filter((h) => isComplete(logFor(data.logs, h.id, date))).length,
  };
}
export function habitVersion(config: HabitConfig, from: string): HabitVersion {
  const { name, icon, color, metric, unit, target, schedule, days, times_per_week } =
    config;
  return {
    name,
    icon,
    color,
    metric,
    unit,
    target,
    schedule,
    days,
    times_per_week,
    from,
  };
}
export function updatedHabit(
  habit: Habit,
  config: HabitConfig,
  date: string,
  startsOn = habitStart(habit),
): Habit {
  // Schedule edits start next Monday; past weeks keep their original schedule.
  const nextWeek = shiftDate(weekStart(date), 7);
  const existing = configOn(habit, date);
  const configChanged =
    JSON.stringify(habitVersion(existing, date)) !==
    JSON.stringify(habitVersion(config, date));
  const immediate = {
    ...config,
    schedule: existing.schedule,
    days: existing.days,
    times_per_week: existing.times_per_week,
  };
  const history = configChanged
    ? habit.history.filter((v) => v.from !== date && v.from !== nextWeek)
    : [...habit.history];
  if (startsOn < habitStart(habit)) {
    const firstVersion = habit.history.reduce<HabitVersion | undefined>(
      (first, version) => (!first || version.from < first.from ? version : first),
      undefined,
    );
    if (!firstVersion || startsOn < firstVersion.from) {
      history.push(habitVersion(firstVersion ?? habit, startsOn));
    }
  }
  if (configChanged) {
    history.push(habitVersion(immediate, date), habitVersion(config, nextWeek));
  }
  return {
    ...habit,
    ...(configChanged ? config : {}),
    ...(startsOn !== habitStart(habit) ? { starts_on: startsOn } : {}),
    history,
  };
}
export function validHabit(c: HabitConfig): boolean {
  return (
    c.name.trim().length > 0 &&
    c.name.length <= 80 &&
    Number.isFinite(c.target) &&
    c.target > 0 &&
    c.target <= 100000 &&
    (c.metric === "check" || c.unit.trim().length > 0) &&
    (c.schedule !== "days" || c.days.length > 0) &&
    Number.isInteger(c.times_per_week) &&
    c.times_per_week >= 1 &&
    c.times_per_week <= 7
  );
}
export function createStarterData(date: string, demo = false): AppData {
  const configs: HabitConfig[] = [
    {
      name: "Study something new",
      icon: "learn",
      color: "lime",
      metric: "duration",
      unit: "minutes",
      target: 30,
      schedule: "daily",
      days: [],
      times_per_week: 3,
    },
    {
      name: "Morning run",
      icon: "run",
      color: "orange",
      metric: "count",
      unit: "km",
      target: 3,
      schedule: "weekly",
      days: [],
      times_per_week: 3,
    },
    {
      name: "Read a book",
      icon: "book",
      color: "purple",
      metric: "count",
      unit: "pages",
      target: 10,
      schedule: "daily",
      days: [],
      times_per_week: 3,
    },
  ];
  const created = demo ? shiftDate(date, -55) : date;
  const habits: Habit[] = configs.map((c, i) => ({
    ...c,
    id: `00000000-0000-4000-8000-00000000000${i + 1}`,
    created_on: created,
    archived_on: null,
    user_id: null,
    history: [habitVersion(c, created)],
  }));
  const logs: HabitLog[] = [];
  if (demo)
    dateRange(created, 55).forEach((d, i) =>
      habits.forEach((h, j) => {
        if ((i + j * 3) % 7 < (h.schedule === "weekly" ? 3 : 5))
          logs.push({
            id: crypto.randomUUID(),
            habit_id: h.id,
            date: d,
            value: h.target,
            target: h.target,
            metric: h.metric,
            unit: h.unit,
            user_id: null,
          });
      }),
    );
  const tasks: Task[] = demo
    ? ["Outline this week’s content", "Reply to emails", "Film extra footage"].map(
        (title, i) => ({
          id: crypto.randomUUID(),
          title,
          date: i === 2 ? shiftDate(date, -1) : date,
          completed_at: null,
          deleted_at: null,
          user_id: null,
        }),
      )
    : [];
  return { habits, logs, tasks };
}
