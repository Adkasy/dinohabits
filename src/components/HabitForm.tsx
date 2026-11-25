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
  habitStart,
  isCalendarDate,
  validHabit,
  type Habit,
  type HabitConfig,
  type HabitIcon,
} from "../domain";
import { useDatePicker } from "../useDatePicker";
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
  learn: "Study",
  run: "Running",
  book: "Reading",
  water: "Water",
  health: "Health",
  focus: "Focus",
  workout: "Exercise",
  sleep: "Sleep",
  write: "Writing",
  mindful: "Meditation",
  food: "Meals",
  content: "Content",
  music: "Music",
  sun: "Morning",
};
const metricExample: Record<HabitConfig["metric"], string> = {
  check: "Example: Tick the box after making your bed.",
  count: "Example: Read 10 pages, run 3 km, or drink 8 glasses of water.",
  duration: "Example: Study for 30 minutes or meditate for 10 minutes.",
};
const defaultConfig: HabitConfig = {
  name: "",
  icon: "learn",
  color: "lime",
  metric: "check",
  unit: "times",
  target: 1,
  schedule: "daily",
  days: [1, 2, 3, 4, 5],
  times_per_week: 3,
};
export function HabitForm({
  habit,
  currentDate,
  busy,
  onClose,
  onSave,
}: {
  habit?: Habit;
  currentDate: string;
  busy: boolean;
  onClose: () => void;
  onSave: (config: HabitConfig, startsOn: string) => Promise<void>;
}) {
  const [value, setValue] = useState<HabitConfig>(() =>
    habit ? { ...configOn(habit, currentDate) } : defaultConfig,
  );
  const [startsOn, setStartsOn] = useState(() =>
    habit ? habitStart(habit) : currentDate,
  );
  const [error, setError] = useState("");
  const { inputRef: startDateInput, pickerEvents: startDatePickerEvents } =
    useDatePicker();
  function update<K extends keyof HabitConfig>(key: K, next: HabitConfig[K]) {
    setValue((v) => ({ ...v, [key]: next }));
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isCalendarDate(startsOn) || startsOn > currentDate) {
      setError("Choose a valid start date on or before today.");
      return;
    }
    const config = {
      ...value,
      name: value.name.trim(),
      unit: value.metric === "check" ? "times" : value.unit.trim(),
      target: value.metric === "check" ? 1 : value.target,
    };
    if (!validHabit(config)) {
      setError("Enter a name, a positive target, a unit, and a valid schedule.");
      return;
    }
    try {
      await onSave(config, startsOn);
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save the habit. Please try again.",
      );
    }
  }
  return (
    <Modal title={habit ? "Edit habit" : "Start a new habit"} onClose={onClose}>
      <p className="muted form-intro">Start with a target you can reach consistently.</p>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label className="field">
            Habit name
            <input
              autoFocus
              value={value.name}
              onChange={(e) => update("name", e.target.value)}
              maxLength={80}
              placeholder="e.g. Read before bed"
              required
            />
          </label>
          <div className="field">
            <label htmlFor="habit-start-date">Start date</label>
            <input
              id="habit-start-date"
              ref={startDateInput}
              className="habit-start-date"
              {...startDatePickerEvents}
              type="date"
              value={startsOn}
              max={currentDate}
              required
              aria-describedby="habit-start-hint"
              onChange={(e) => {
                setStartsOn(e.target.value);
                setError("");
              }}
              onInvalid={() => setError("Choose a valid start date on or before today.")}
            />
            <span className="field-hint" id="habit-start-hint">
              Pick an earlier date to log past check-ins.
            </span>
          </div>
          <div className="field">
            Choose an icon
            <div className="option-row">
              {HABIT_ICON_IDS.map((id) => {
                const Icon = HABIT_ICONS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={`${iconLabels[id]} icon`}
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
            Colour
            <div className="option-row">
              {HABIT_COLORS.map((color) => (
                <button
                  type="button"
                  key={color}
                  aria-label={`${color[0].toUpperCase() + color.slice(1)} colour`}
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
            Tracking method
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
                      ? "minutes"
                      : metric === "count"
                        ? "pages"
                        : "times",
                }));
              }}
            >
              <option value="check">Checklist</option>
              <option value="count">Quantity</option>
              <option value="duration">Duration</option>
            </SelectField>
          </label>
          <p className="field-hint metric-example" id="habit-metric-example">
            {metricExample[value.metric]}
          </p>
          {value.metric !== "check" && (
            <div className="form-grid">
              <label className="field">
                Target per day or session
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
                Unit
                <input
                  value={value.unit}
                  maxLength={20}
                  onChange={(e) => update("unit", e.target.value)}
                  placeholder="pages"
                  required
                />
              </label>
            </div>
          )}
          <label className="field">
            Schedule
            <SelectField
              value={value.schedule}
              onChange={(e) =>
                update("schedule", e.target.value as HabitConfig["schedule"])
              }
            >
              <option value="daily">Every day</option>
              <option value="days">Specific days</option>
              <option value="weekly">Flexible weekly goal</option>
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
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]}
                </button>
              ))}
            </div>
          )}
          {value.schedule === "weekly" && (
            <label className="field">
              Sessions per week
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
                Choose any day. One completed session can earn XP each day.
              </span>
            </label>
          )}
          {habit && (
            <p className="form-note">
              Target changes apply to new logs from today. Schedule changes start next
              Monday.
            </p>
          )}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <button className="button primary full" type="submit">
            {busy ? "Saving…" : habit ? "Save changes" : "Create habit"}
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
