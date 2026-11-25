import { useState } from "react";
import { configOn, dateLabel, type Habit, type HabitLog, type Task } from "../domain";
import { Modal } from "./Modal";

export function RecordModal({
  habit,
  log,
  date,
  busy,
  onClose,
  onSave,
}: {
  habit: Habit;
  log?: HabitLog;
  date: string;
  busy: boolean;
  onClose: () => void;
  onSave: (value: number) => Promise<void>;
}) {
  const config = configOn(habit, date),
    target = log?.target ?? config.target,
    unit = log?.unit ?? config.unit;
  const [value, setValue] = useState(log?.value ? String(log.value) : ""),
    [error, setError] = useState("");
  return (
    <Modal title={`Log ${config.name}`} onClose={onClose}>
      <p className="muted">
        {dateLabel(date)} · target {target} {unit}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value === "") return;
          void onSave(Number(value))
            .then(onClose)
            .catch(() =>
              setError("Could not save your progress. Check the amount and try again."),
            );
        }}
      >
        <label className="field record-field">
          Recorded amount ({unit})
          <input
            autoFocus
            type="number"
            min="0"
            max="100000"
            step="any"
            required
            placeholder="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <p className="field-hint">
          Enter the total for this date. You can update it as you go.
        </p>
        <div className="quick-record">
          <button
            className="button secondary small"
            type="button"
            onClick={() => setValue(String(target))}
          >
            Use target amount
          </button>
          <button className="text-button" type="button" onClick={() => setValue("0")}>
            Reset to 0
          </button>
        </div>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <button className="button primary full" disabled={busy} type="submit">
          {busy ? "Saving…" : "Save progress"}
        </button>
      </form>
    </Modal>
  );
}
export function TaskModal({
  task,
  busy,
  onClose,
  onSave,
}: {
  task: Task;
  busy: boolean;
  onClose: () => void;
  onSave: (task: Task) => Promise<void>;
}) {
  const [title, setTitle] = useState(task.title),
    [date, setDate] = useState(task.date),
    [error, setError] = useState("");
  return (
    <Modal title="Edit task" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          void onSave({ ...task, title: title.trim(), date })
            .then(onClose)
            .catch(() => setError("Could not save the task. Please try again."));
        }}
      >
        <label className="field">
          Task
          <input
            autoFocus
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="field">
          Date
          <input
            type="date"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <button className="button primary full" type="submit" disabled={busy}>
          Save changes
        </button>
      </form>
    </Modal>
  );
}
