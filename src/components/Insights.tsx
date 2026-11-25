import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { Activity, CircleCheck, TrendingUp, CalendarDays } from "lucide-react";
import {
  configOn,
  dateLabel,
  dateRange,
  isComplete,
  logFor,
  shiftDate,
  weeklyStats,
  weekStart,
  type AppData,
} from "../domain";

export default function Insights({ data, date }: { data: AppData; date: string }) {
  const [weeks, setWeeks] = useState(4);
  const [habitId, setHabitId] = useState(data.habits[0]?.id ?? "");
  const [showTable, setShowTable] = useState(false);
  const stats = weeklyStats(data, date);
  const dates = dateRange(shiftDate(date, -(weeks * 7 - 1)), weeks * 7);
  const chart = dates.map((d) => ({
    date: dateLabel(d, { day: "numeric", month: "short" }),
    completed: data.logs.filter((log) => log.date === d && isComplete(log)).length,
  }));
  const completed = data.logs.filter(isComplete);
  const days = new Set(completed.map((l) => l.date)).size;
  const heatDates = dateRange(shiftDate(weekStart(date), -77), 84);
  const selected = data.habits.find((h) => h.id === habitId) ?? data.habits[0];
  const config = selected ? configOn(selected, date) : null;
  const trend = dateRange(shiftDate(date, -13), 14).map((d) => {
    const log = selected ? logFor(data.logs, selected.id, d) : undefined;
    return {
      date: dateLabel(d, { day: "numeric", month: "short" }),
      value: log?.value ?? null,
      target: log?.target ?? config?.target ?? 0,
    };
  });
  const tooltipStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    color: "var(--text)",
    fontSize: 13,
  };
  return (
    <>
      <div className="stats-grid insight-stats">
        <div className="stat-card">
          <span className="stat-label">
            <TrendingUp size={17} />
            Weekly progress
          </span>
          <strong>
            {stats.percent}
            <small>%</small>
          </strong>
          <span>
            {stats.completed} dari {stats.planned} target minggu ini
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            <CircleCheck size={17} />
            Habit check-ins
          </span>
          <strong>{completed.length}</strong>
          <span>Target harian / sesi yang tercapai</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            <Activity size={17} />
            Active days
          </span>
          <strong>{days}</strong>
          <span>Hari dengan habit yang tercapai</span>
        </div>
      </div>
      <section className="card chart-card">
        <div className="section-heading">
          <div>
            <h2>Small steps, over time.</h2>
            <p className="muted">Jumlah target habit yang tercapai per hari.</p>
          </div>
          <select
            aria-label="Rentang chart"
            className="compact-select"
            value={weeks}
            onChange={(e) => setWeeks(Number(e.target.value))}
          >
            <option value={1}>7 days</option>
            <option value={4}>28 days</option>
            <option value={12}>84 days</option>
          </select>
        </div>
        <div
          className="chart-wrap"
          role="img"
          aria-label={`Chart aktivitas ${weeks * 7} hari, ${chart.reduce((n, x) => n + x.completed, 0)} habit tercapai`}
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chart} margin={{ top: 16, right: 8, left: -25, bottom: 0 }}>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                minTickGap={35}
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--muted)", fontSize: 12 }}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--hover)" }} />
              <Bar
                dataKey="completed"
                name="Habit tercapai"
                fill="var(--chart-primary)"
                radius={[5, 5, 0, 0]}
                maxBarSize={30}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {completed.length === 0 && (
          <p className="chart-empty">
            Belum ada check-in. Langkah pertama lo bakal muncul di sini.
          </p>
        )}
        <button
          className="text-button"
          onClick={() => setShowTable(!showTable)}
          aria-expanded={showTable}
        >
          {showTable ? "Sembunyikan data" : "Lihat data chart"}
        </button>
        {showTable && (
          <div className="table-scroll">
            <table>
              <caption>Habit tercapai per hari</caption>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Habit tercapai</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((x) => (
                  <tr key={x.date}>
                    <td>{x.date}</td>
                    <td>{x.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="insights-bottom">
        <section className="card heatmap-card">
          <div className="section-heading">
            <div>
              <h2>Your consistency garden</h2>
              <p className="muted">Satu kotak, satu hari. Setiap usaha punya tempat.</p>
            </div>
            <CalendarDays size={20} className="muted" />
          </div>
          <div className="heatmap-scroll">
            <div className="heatmap" role="img" aria-label="Kalender aktivitas 12 minggu">
              {heatDates.map((d) => {
                const count = data.logs.filter(
                  (l) => l.date === d && isComplete(l),
                ).length;
                return (
                  <div
                    key={d}
                    className={`heat-cell heat-${d > date ? "future" : Math.min(count, 3)}`}
                    title={`${dateLabel(d)}: ${d > date ? "belum dimulai" : `${count} habit tercapai`}`}
                  />
                );
              })}
            </div>
          </div>
          <div className="heatmap-legend">
            <span>
              {dateLabel(heatDates[0], { day: "numeric", month: "short" })} –{" "}
              {dateLabel(heatDates[83], { day: "numeric", month: "short" })}
            </span>
            <span>
              Less <i className="heat-cell heat-0" />
              <i className="heat-cell heat-1" />
              <i className="heat-cell heat-2" />
              <i className="heat-cell heat-3" /> More
            </span>
          </div>
        </section>
        <section className="card">
          <div className="section-heading">
            <div>
              <h2>This week’s habits</h2>
              <p className="muted">Sesuai jadwal masing-masing habit.</p>
            </div>
          </div>
          <div className="habit-breakdown">
            {data.habits
              .filter((h) => !h.archived_on || h.archived_on >= weekStart(date))
              .map((h) => {
                const s = weeklyStats({ ...data, habits: [h] }, date);
                return (
                  <div key={h.id}>
                    <div className="breakdown-label">
                      <span>{h.name}</span>
                      <strong>
                        {s.completed}/{s.planned}
                      </strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill fill-${h.color}`}
                        style={{ width: `${s.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            {!data.habits.length && (
              <p className="muted">Tambah habit pertama lo buat mulai melihat progres.</p>
            )}
          </div>
        </section>
      </div>
      {selected && (
        <section className="card chart-card">
          <div className="section-heading">
            <div>
              <h2>A closer look</h2>
              <p className="muted">
                Jumlah yang lo catat · {config?.unit} · 14 hari terakhir.
              </p>
            </div>
            <select
              aria-label="Pilih habit untuk tren"
              className="compact-select"
              value={selected.id}
              onChange={(e) => setHabitId(e.target.value)}
            >
              {data.habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
          <div
            className="chart-wrap small"
            role="img"
            aria-label={`Tren ${selected.name} selama 14 hari`}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={trend}
                margin={{ top: 16, right: 12, left: -25, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={35}
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  dataKey="target"
                  name="Target"
                  stroke="var(--muted)"
                  strokeDasharray="5 5"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name="Tercatat"
                  stroke="var(--chart-primary)"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "var(--surface)" }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="field-hint">
            Garis putus-putus = target. Hari tanpa catatan dibiarkan kosong.
          </p>
        </section>
      )}
    </>
  );
}
