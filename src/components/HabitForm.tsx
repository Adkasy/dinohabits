import { useState, type FormEvent } from "react";
import {
  BookOpen,
  GraduationCap,
  Footprints,
  Droplets,
  Heart,
  Focus,
  Check,
  Clock3,
  Hash,
  Dumbbell,
  Moon,
  PenLine,
  Flower2,
  Utensils,
  Camera,
  Music,
  Sun,
} from "lucide-react";
import {
  configOn,
  HABIT_COLORS,
  HABIT_ICON_IDS,
  today,
  validHabit,
  type Habit,
  type HabitConfig,
  type HabitIcon,
} from "../domain";
import { Modal } from "./Modal";
import { SelectField } from "./SelectField";

export const HABIT_ICONS = {
  learn: GraduationCap,
  run: Footprints,
  book: BookOpen,
  water: Droplets,
  health: Heart,
  focus: Focus,
  workout: Dumbbell,
  sleep: Moon,
  write: PenLine,
  mindful: Flower2,
  food: Utensils,
  content: Camera,
  music: Music,
  sun: Sun,
};
const iconLabels: Record<HabitIcon, string> = {
  learn: "Belajar",
  run: "Lari",
  book: "Baca",
  water: "Minum",
  health: "Kesehatan",
  focus: "Fokus",
  workout: "Olahraga",
  sleep: "Tidur",
  write: "Menulis",
  mindful: "Meditasi",
  food: "Makan",
  content: "Konten",
  music: "Musik",
  sun: "Pagi",
};
const metricExample: Record<HabitConfig["metric"], string> = {
  check: "Contoh: centang setelah merapikan tempat tidur.",
  count: "Contoh: baca 10 halaman, lari 3 km, atau minum 8 gelas.",
  duration: "Contoh: belajar 30 menit atau meditasi 10 menit.",
};
const defaultConfig: HabitConfig = {
  name: "",
  icon: "learn",
  color: "lime",
  metric: "check",
  unit: "kali",
  target: 1,
  schedule: "daily",
  days: [1, 2, 3, 4, 5],
  times_per_week: 3,
};
export function HabitForm({
  habit,
  busy,
  onClose,
  onSave,
}: {
  habit?: Habit;
  busy: boolean;
  onClose: () => void;
  onSave: (config: HabitConfig) => Promise<void>;
}) {
  const [value, setValue] = useState<HabitConfig>(() =>
    habit ? { ...configOn(habit, today()) } : defaultConfig,
  );
  const [error, setError] = useState("");
  function update<K extends keyof HabitConfig>(key: K, next: HabitConfig[K]) {
    setValue((v) => ({ ...v, [key]: next }));
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const config = {
      ...value,
      name: value.name.trim(),
      unit: value.metric === "check" ? "kali" : value.unit.trim(),
      target: value.metric === "check" ? 1 : value.target,
    };
    if (!validHabit(config)) {
      setError("Isi nama, target positif, satuan, dan jadwal yang valid.");
      return;
    }
    try {
      await onSave(config);
      onClose();
    } catch {
      setError("Belum tersimpan. Coba lagi, ya.");
    }
  }
  return (
    <Modal title={habit ? "Edit habit" : "Start a new habit"} onClose={onClose}>
      <p className="muted form-intro">Mulai dari langkah kecil yang bisa lo ulang.</p>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label className="field">
            Nama habit
            <input
              autoFocus
              value={value.name}
              onChange={(e) => update("name", e.target.value)}
              maxLength={80}
              placeholder="Misalnya: baca sebelum tidur"
              required
            />
          </label>
          <div className="field">
            Pilih ikon
            <div className="option-row">
              {HABIT_ICON_IDS.map((id) => {
                const Icon = HABIT_ICONS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Ikon ${iconLabels[id]}`}
                    title={iconLabels[id]}
                    aria-pressed={value.icon === id}
                    className={`choice icon-choice ${value.icon === id ? "selected" : ""}`}
                    onClick={() => update("icon", id)}
                  >
                    <Icon size={21} />
                  </button>
                );
              })}
            </div>
          </div>
          <div className="field">
            Warna
            <div className="option-row">
              {HABIT_COLORS.map((color) => (
                <button
                  type="button"
                  key={color}
                  aria-label={`Warna ${color}`}
                  title={color}
                  aria-pressed={value.color === color}
                  className={`color-choice tone-${color}`}
                  onClick={() => update("color", color)}
                >
                  {value.color === color ? <Check size={17} /> : null}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            Cara mencatat
            <SelectField
              aria-describedby="habit-metric-example"
              value={value.metric}
              onChange={(e) => {
                const metric = e.target.value as HabitConfig["metric"];
                setValue((v) => ({
                  ...v,
                  metric,
                  target: metric === "check" ? 1 : metric === "duration" ? 30 : 10,
                  unit:
                    metric === "duration"
                      ? "menit"
                      : metric === "count"
                        ? "halaman"
                        : "kali",
                }));
              }}
            >
              <option value="check">Checklist</option>
              <option value="count">Jumlah</option>
              <option value="duration">Durasi</option>
            </SelectField>
          </label>
          <p className="field-hint metric-example" id="habit-metric-example">
            {metricExample[value.metric]}
          </p>
          {value.metric !== "check" && (
            <div className="form-grid">
              <label className="field">
                Target per hari / sesi
                <input
                  type="number"
                  min="0.01"
                  max="100000"
                  step="any"
                  value={value.target || ""}
                  onChange={(e) => update("target", Number(e.target.value))}
                  required
                />
              </label>
              <label className="field">
                Satuan
                <input
                  value={value.unit}
                  maxLength={20}
                  onChange={(e) => update("unit", e.target.value)}
                  placeholder="halaman"
                  required
                />
              </label>
            </div>
          )}
          <label className="field">
            Jadwal
            <SelectField
              value={value.schedule}
              onChange={(e) =>
                update("schedule", e.target.value as HabitConfig["schedule"])
              }
            >
              <option value="daily">Setiap hari</option>
              <option value="days">Hari tertentu</option>
              <option value="weekly">Beberapa kali seminggu</option>
            </SelectField>
          </label>
          {value.schedule === "days" && (
            <div className="option-row day-choices">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={value.days.includes(d)}
                  className={`choice ${value.days.includes(d) ? "selected" : ""}`}
                  onClick={() =>
                    update(
                      "days",
                      value.days.includes(d)
                        ? value.days.filter((x) => x !== d)
                        : [...value.days, d],
                    )
                  }
                >
                  {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][d]}
                </button>
              ))}
            </div>
          )}
          {value.schedule === "weekly" && (
            <label className="field">
              Target sesi per minggu
              <input
                type="number"
                min="1"
                max="7"
                step="1"
                value={value.times_per_week || ""}
                onChange={(e) => update("times_per_week", Number(e.target.value))}
                required
              />
              <span className="field-hint">
                Bebas pilih hari. Maksimal satu sesi yang menghasilkan XP per hari.
              </span>
            </label>
          )}
          {habit && (
            <p className="form-note">
              Target baru berlaku mulai hari ini untuk catatan baru. Perubahan jadwal
              mulai Senin depan supaya riwayat minggu ini tetap konsisten.
            </p>
          )}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <button className="button primary full" type="submit">
            {busy ? "Menyimpan…" : habit ? "Save changes" : "Create habit"}
          </button>
        </fieldset>
      </form>
    </Modal>
  );
}

export function MetricIcon({ metric }: { metric: HabitConfig["metric"] }) {
  const Icon = metric === "duration" ? Clock3 : metric === "count" ? Hash : Check;
  return <Icon size={14} />;
}
