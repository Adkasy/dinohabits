import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  configOn,
  dateLabel,
  dateRange,
  habitStart,
  isComplete,
  scheduledOn,
  shiftDate,
  weekStart,
  type AppData,
  type Habit,
  type HabitLog,
} from "../domain";

const statuses = {
  complete: { label: "Completed", Icon: Check },
  missed: { label: "Not completed", Icon: X },
};
type Status = keyof typeof statuses;

function statusFor(
  habit: Habit,
  date: string,
  today: string,
  log?: HabitLog,
): Status | null {
  if (date > today) return null;
  if (isComplete(log)) return "complete";
  if (date === today) return null;
  if (log && log.value > 0) return "missed";
  return scheduledOn(habit, date) && configOn(habit, date).schedule !== "weekly"
    ? "missed"
    : null;
}

function StatusMark({ status }: { status: Status }) {
  const { Icon } = statuses[status];
  return (
    <span className={`history-mark history-${status}`}>
      <Icon size={15} aria-hidden="true" />
    </span>
  );
}

export function HabitHistory({ data, today }: { data: AppData; today: string }) {
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);
  const currentWeek = weekStart(today);
  const firstDate = data.habits.reduce((earliest, habit) => {
    const date = habitStart(habit);
    return date < earliest ? date : earliest;
  }, currentWeek);
  const firstWeek = weekStart(firstDate);
  const requestedWeek = selectedWeek ?? currentWeek;
  const start = requestedWeek < firstWeek ? firstWeek : requestedWeek;
  const dates = dateRange(start, 7);
  const end = dates[6];
  const crossesYear = start.slice(0, 4) !== end.slice(0, 4);
  const logs = new Map<string, Map<string, HabitLog>>();
  for (const log of data.logs) {
    if (log.date < start || log.date > end || log.date > today) continue;
    let habitLogs = logs.get(log.habit_id);
    if (!habitLogs) {
      habitLogs = new Map();
      logs.set(log.habit_id, habitLogs);
    }
    habitLogs.set(log.date, log);
  }
  const habits = data.habits.filter(
    (habit) => logs.has(habit.id) || dates.some((date) => scheduledOn(habit, date)),
  );

  return (
    <section className="card chart-card habit-history">
      <div className="section-heading">
        <h2>Habit history</h2>
        <div className="history-week">
          <button
            className="icon-button"
            aria-label="Previous history week"
            disabled={start <= firstWeek}
            onClick={() => setSelectedWeek(shiftDate(start, -7))}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="history-week-label" aria-live="polite">
            {dateLabel(start, {
              day: "numeric",
              month: "short",
              year: crossesYear ? "numeric" : undefined,
            })}{" "}
            – {dateLabel(end, { day: "numeric", month: "short", year: "numeric" })}
          </span>
          <button
            className="icon-button"
            aria-label="Next history week"
            disabled={start >= currentWeek}
            onClick={() => {
              const next = shiftDate(start, 7);
              setSelectedWeek(next === currentWeek ? null : next);
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      {habits.length > 0 ? (
        <>
          <div
            className="history-scroll"
            role="region"
            aria-label="Scrollable habit history"
            tabIndex={0}
          >
            <table className="history-table" aria-label="Habit history by date">
              <colgroup>
                <col className="history-name-col" />
                <col span={7} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Habit</th>
                  {dates.map((date) => (
                    <th
                      scope="col"
                      key={date}
                      aria-label={dateLabel(date, {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    >
                      <span>{dateLabel(date, { weekday: "short" })}</span>
                      <time dateTime={date}>
                        {dateLabel(date, { day: "numeric", month: "short" })}
                      </time>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.map((habit) => (
                  <tr key={habit.id}>
                    <th scope="row">{configOn(habit, end).name}</th>
                    {dates.map((date) => {
                      const log = logs.get(habit.id)?.get(date);
                      const status = statusFor(habit, date, today, log);
                      if (!status) return <td key={date} />;
                      const label = statuses[status].label;
                      const detail =
                        log && log.metric !== "check" && log.value > 0
                          ? `${label} (${log.value}/${log.target} ${log.unit})`
                          : label;
                      return (
                        <td key={date} title={detail} aria-label={detail}>
                          <StatusMark status={status} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="history-legend">
            {(Object.keys(statuses) as Status[]).map((status) => (
              <li key={status}>
                <StatusMark status={status} />
                {statuses[status].label}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="muted history-empty">
          No habits were scheduled or logged this week.
        </p>
      )}
    </section>
  );
}
