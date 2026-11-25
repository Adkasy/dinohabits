import {
  createStarterData,
  habitStart,
  today,
  type AppData,
  type Habit,
  type HabitLog,
  type Task,
} from "./domain";
import { parseBackup } from "./backup";

export interface Repository {
  mode: "demo" | "local";
  load(): Promise<AppData>;
  saveHabit(habit: Habit): Promise<void>;
  updateHabit(
    id: string,
    update: (habit: Habit, logs: HabitLog[]) => Habit,
  ): Promise<void>;
  deleteHabit(id: string): Promise<void>;
  saveLog(log: HabitLog): Promise<void>;
  saveTask(task: Task): Promise<void>;
  replace?(data: AppData): Promise<void>;
  resetDemo?(): Promise<void>;
}
function localRepository(demo = false): Repository {
  const storageKey = demo ? "dinohabits:demo:v1" : "dinohabits:local:v1";
  const demoData = () => createStarterData(today(), true);
  function write(data: AppData) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, data }));
    } catch {
      throw new Error(
        "Browser storage is full or disabled. Export a backup and try again.",
      );
    }
  }
  const read = (): AppData => {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        return parseBackup(JSON.stringify({ app: "DinoHabits", ...parsed }));
      } catch {
        throw new Error(
          "Could not read local data. Your original records are still saved. Try restoring a backup from Settings.",
        );
      }
    }
    const data: AppData = demo ? demoData() : { habits: [], logs: [], tasks: [] };
    write(data);
    return data;
  };
  function requireHabit(data: AppData, id: string) {
    const habit = data.habits.find((item) => item.id === id);
    if (!habit) throw new Error("This habit no longer exists.");
    return habit;
  }
  function upsert<T extends { id: string }>(data: AppData, key: keyof AppData, value: T) {
    const rows = data[key] as unknown as T[];
    const i = rows.findIndex((x) => x.id === value.id);
    if (i < 0) rows.push(value);
    else rows[i] = value;
    write(data);
  }
  return {
    mode: demo ? "demo" : "local",
    load: async () => read(),
    saveHabit: async (habit) => upsert(read(), "habits", habit),
    updateHabit: async (id, update) => {
      const data = read();
      const habit = requireHabit(data, id);
      upsert(data, "habits", update(habit, data.logs));
    },
    deleteHabit: async (id) => {
      const data = read();
      write({
        ...data,
        habits: data.habits.filter((habit) => habit.id !== id),
        logs: data.logs.filter((log) => log.habit_id !== id),
      });
    },
    saveLog: async (log) => {
      const data = read();
      const habit = requireHabit(data, log.habit_id);
      if (log.date < habitStart(habit)) {
        throw new Error("Choose a date on or after the habit’s start date.");
      }
      upsert(data, "logs", log);
    },
    saveTask: async (task) => upsert(read(), "tasks", task),
    replace: async (data) => {
      write(data);
    },
    resetDemo: demo ? async () => write(demoData()) : undefined,
  };
}
export function makeRepository(): Repository {
  if (new URLSearchParams(location.search).get("demo") === "1")
    return localRepository(true);
  return localRepository();
}
