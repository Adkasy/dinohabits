import {
  createStarterData,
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
  saveLog(log: HabitLog): Promise<void>;
  saveTask(task: Task): Promise<void>;
  replace?(data: AppData): Promise<void>;
}
function localRepository(demo = false): Repository {
  const storageKey = demo ? "dinohabits:demo:v1" : "dinohabits:local:v1";
  function write(data: AppData) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, data }));
    } catch {
      throw new Error(
        "Penyimpanan browser penuh atau tidak diizinkan. Export backup lalu coba lagi.",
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
          "Data lokal belum bisa dibaca. Data asli tetap disimpan; coba pulihkan dari backup lewat Settings.",
        );
      }
    }
    const data: AppData = demo
      ? createStarterData(today(), true)
      : { habits: [], logs: [], tasks: [] };
    write(data);
    return data;
  };
  async function upsert<T extends { id: string }>(key: keyof AppData, value: T) {
    const data = read();
    const rows = data[key] as unknown as T[];
    const i = rows.findIndex((x) => x.id === value.id);
    if (i < 0) rows.push(value);
    else rows[i] = value;
    write(data);
  }
  return {
    mode: demo ? "demo" : "local",
    load: async () => read(),
    saveHabit: (h) => upsert("habits", h),
    saveLog: (l) => upsert("logs", l),
    saveTask: (t) => upsert("tasks", t),
    replace: async (data) => {
      write(data);
    },
  };
}
export function makeRepository(): Repository {
  if (new URLSearchParams(location.search).get("demo") === "1")
    return localRepository(true);
  return localRepository();
}
