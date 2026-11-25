import {
  HABIT_COLORS,
  HABIT_ICON_IDS,
  validHabit,
  type AppData,
  type Color,
  type HabitConfig,
  type HabitIcon,
} from "./domain";

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max = 200): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max;
const date = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;
const finite = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100000;
function config(v: unknown): v is HabitConfig {
  if (!isObject(v)) return false;
  return (
    text(v.name, 80) &&
    HABIT_ICON_IDS.includes(v.icon as HabitIcon) &&
    HABIT_COLORS.includes(v.color as Color) &&
    ["check", "count", "duration"].includes(v.metric as string) &&
    ["daily", "days", "weekly"].includes(v.schedule as string) &&
    typeof v.unit === "string" &&
    v.unit.length <= 20 &&
    Array.isArray(v.days) &&
    v.days.every((x) => Number.isInteger(x) && x >= 0 && x <= 6) &&
    validHabit(v as unknown as HabitConfig)
  );
}
export function parseBackup(raw: string): AppData {
  if (raw.length > 10000000) throw new Error("The file exceeds the 10 MB limit.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (
    !isObject(parsed) ||
    parsed.app !== "DinoHabits" ||
    parsed.version !== 1 ||
    !isObject(parsed.data)
  )
    throw new Error("Choose a version 1 DinoHabits backup.");
  const data = parsed.data;
  for (const key of ["habits", "logs", "tasks"])
    if (!Array.isArray(data[key]) || data[key].length > 50000)
      throw new Error("The backup structure is invalid.");
  const { habits, logs, tasks } = data as unknown as AppData;
  if (
    !habits.every(
      (h) =>
        isObject(h) &&
        text(h.id, 80) &&
        config(h) &&
        date(h.created_on) &&
        (h.archived_on === null || date(h.archived_on)) &&
        Array.isArray(h.history) &&
        h.history.length <= 10000 &&
        h.history.every((v) => config(v) && date(v.from)) &&
        (h.inactive_periods === undefined ||
          (Array.isArray(h.inactive_periods) &&
            h.inactive_periods.every(
              (p) =>
                isObject(p) &&
                date(p.from) &&
                (p.until === null || (date(p.until) && p.until >= p.from)),
            ))),
    )
  )
    throw new Error("The backup contains invalid habit data.");
  const ids = new Set(habits.map((h) => h.id));
  if (ids.size !== habits.length)
    throw new Error("The backup contains duplicate habit IDs.");
  if (
    !logs.every(
      (l) =>
        isObject(l) &&
        text(l.id, 80) &&
        ids.has(l.habit_id) &&
        date(l.date) &&
        finite(l.value) &&
        finite(l.target) &&
        l.target > 0 &&
        ["check", "count", "duration"].includes(l.metric) &&
        typeof l.unit === "string" &&
        l.unit.length <= 20,
    )
  )
    throw new Error("The backup contains invalid activity logs.");
  if (
    new Set(logs.map((l) => `${l.habit_id}:${l.date}`)).size !== logs.length ||
    new Set(logs.map((l) => l.id)).size !== logs.length
  )
    throw new Error("The backup contains duplicate activity logs.");
  if (
    !tasks.every(
      (t) =>
        isObject(t) &&
        text(t.id, 80) &&
        text(t.title, 200) &&
        date(t.date) &&
        (t.completed_at === null ||
          (text(t.completed_at) && !Number.isNaN(Date.parse(t.completed_at)))) &&
        (t.deleted_at === null ||
          (text(t.deleted_at) && !Number.isNaN(Date.parse(t.deleted_at)))),
    )
  )
    throw new Error("The backup contains invalid task data.");
  if (new Set(tasks.map((t) => t.id)).size !== tasks.length)
    throw new Error("The backup contains duplicate task IDs.");
  // Normalize ownership so local backups cannot later assign data to another account.
  return {
    habits: habits.map((h) => ({ ...h, user_id: null })),
    logs: logs.map((l) => ({ ...l, user_id: null })),
    tasks: tasks.map((t) => ({ ...t, user_id: null })),
  };
}
export function serializeBackup(data: AppData) {
  return JSON.stringify(
    {
      app: "DinoHabits",
      version: 1,
      exported_at: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}
