import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  Minus,
  MoveHorizontal,
  X,
} from "lucide-react";
import {
  configOn,
  dateLabel,
  dateRange,
  isComplete,
  scheduledOn,
  shiftDate,
  weekStart,
  type AppData,
  type Habit,
  type HabitLog,
} from "../domain";

const statuses = {
  complete: { label: "Tercapai", Icon: Check },
  partial: { label: "Belum mencapai target", Icon: Circle },
  missed: { label: "Terlewat", Icon: X },
  flexible: { label: "Hari fleksibel", Icon: MoveHorizontal },
  off: { label: "Di luar jadwal", Icon: Minus },
  pending: { label: "Menunggu", Icon: Clock3 },
};
type Status = keyof typeof statuses;

function statusFor(habit: Habit, date: string, today: string, log?: HabitLog): Status {
  if (date <= today && isComplete(log)) return "complete";
  if (date <= today && log && log.value > 0) return "partial";
  if (!scheduledOn(habit, date)) return "off";
  if (configOn(habit, date).schedule === "weekly") return "flexible";
  return date < today ? "missed" : "pending";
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
  const firstDate = data.habits.reduce(
    (earliest, habit) => (habit.created_on < earliest ? habit.created_on : earliest),
    currentWeek,
  );
  const firstWeek = weekStart(firstDate);
  const requestedWeek = selectedWeek ?? currentWeek;
  const start = requestedWeek < firstWeek ? firstWeek : requestedWeek;
  const dates = dateRange(start, 7);
  const end = dates[6];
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
        <h2>Riwayat per habit</h2>
        <div className="history-week">
          <button
            className="icon-button"
            aria-label="Minggu riwayat sebelumnya"
            disabled={start <= firstWeek}
            onClick={() => setSelectedWeek(shiftDate(start, -7))}
          >
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">
            {dateLabel(start, { day: "numeric", month: "short" })} –{" "}
            {dateLabel(end, { day: "numeric", month: "short", year: "numeric" })}
          </span>
          <button
            className="icon-button"
            aria-label="Minggu riwayat berikutnya"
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
            aria-label="Gulir tabel riwayat"
            tabIndex={0}
          >
            <table className="history-table" aria-label="Riwayat habit per tanggal">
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
          <p className="field-hint">Habit mingguan bisa dikerjakan di hari mana aja.</p>
        </>
      ) : (
        <p className="muted history-empty">
          Belum ada habit terjadwal atau tercatat di minggu ini.
        </p>
      )}
    </section>
  );
}
