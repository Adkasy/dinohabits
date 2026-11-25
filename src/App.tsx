import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Download,
  Egg,
  ExternalLink,
  Leaf,
  LoaderCircle,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  Upload,
  X,
  Zap,
  Archive,
  Home,
  AlertCircle,
  Info,
} from "lucide-react";
import {
  configOn,
  createStarterData,
  dateLabel,
  dateRange,
  dayOfWeek,
  dayStats,
  EMPTY_DATA,
  habitStart,
  habitVersion,
  isComplete,
  logFor,
  petProgress,
  scheduledOn,
  scheduleLabel,
  shiftDate,
  today,
  updatedHabit,
  weeklyCount,
  weeklyProgress,
  weekStart,
  xpTotal,
  type AppData,
  type Habit,
  type HabitConfig,
  type HabitLog,
  type Task,
} from "./domain";
import { makeRepository } from "./repository";
import { parseBackup, serializeBackup } from "./backup";
import { Dino } from "./components/Dino";
import { HABIT_ICONS, HabitForm, MetricIcon } from "./components/HabitForm";
import { IconButton } from "./components/IconButton";
import { Modal } from "./components/Modal";
import { MyDino } from "./components/MyDino";
import { RecordModal, TaskModal } from "./components/ActivityModals";

const Insights = lazy(() => import("./components/Insights"));
type Page = "today" | "habits" | "insights" | "dino";
type Toast = { text: string; undo?: () => void };
type Confirmation = { kind: "delete-habit"; habit: Habit } | { kind: "reset-demo" };
const NAV = [
  { id: "today", label: "Today", icon: Home },
  { id: "habits", label: "Habits", icon: CalendarDays },
  { id: "insights", label: "Insights", icon: BarChart3 },
  { id: "dino", label: "My Dino", icon: Egg },
] as const;

function canOpenDatePicker(input: HTMLInputElement): boolean {
  // On iOS, the native date picker opens when the input receives focus.
  return (
    typeof input.showPicker === "function" && !CSS.supports("-webkit-touch-callout: none")
  );
}

export function App() {
  const [repository] = useState(makeRepository);
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false),
    requestRef = useRef(0);
  const [currentDate, setCurrentDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [page, setPage] = useState<Page>("today");
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "light",
  );
  const [habitForm, setHabitForm] = useState<Habit | "new" | null>(null);
  const [recording, setRecording] = useState<Habit | null>(null);
  const [settings, setSettings] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [confirmationError, setConfirmationError] = useState("");
  const [showWeeklyInfo, setShowWeeklyInfo] = useState(false);
  const [showHabitInfo, setShowHabitInfo] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDate, setTaskDate] = useState(today);
  const taskDateInput = useRef<HTMLInputElement>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [importing, setImporting] = useState<AppData | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    const request = ++requestRef.current;
    try {
      const next = await repository.load();
      if (request !== requestRef.current) return;
      setData(next);
      setError("");
      setLoaded(true);
    } catch (e) {
      if (request === requestRef.current) {
        setError(e instanceof Error ? e.message : "Could not open browser storage.");
        setLoaded(true);
      }
    }
  }, [repository]);
  useEffect(() => {
    void reload();
    const onFocus = () => {
      if (!busyRef.current) void reload();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key?.startsWith("dinohabits:") && !busyRef.current) void reload();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      requestRef.current++;
    };
  }, [reload]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = today();
      if (next !== currentDate) {
        setSelectedDate((d) => (d === currentDate ? next : d));
        setTaskDate((d) => (d === currentDate ? next : d));
        setCurrentDate(next);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [currentDate]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => setCelebrate(false), 1600);
    return () => clearTimeout(timer);
  }, [celebrate]);

  async function mutate(action: () => Promise<void>) {
    if (busyRef.current) throw new Error("Wait for the previous change to save.");
    busyRef.current = true;
    setBusy(true);
    requestRef.current++;
    try {
      await action();
      const next = await repository.load();
      setData(next);
      setError("");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Your changes could not be saved.";
      setToast({ text: `${message} Please try again.` });
      throw e;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function notify(text: string, undo?: () => void) {
    setToast({ text, undo });
  }
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("dinohabits:theme", next);
    } catch {
      /* Theme still works when storage is full. */
    }
  }
  async function saveHabit(config: HabitConfig, startsOn: string) {
    if (habitForm && habitForm !== "new") {
      const id = habitForm.id;
      await mutate(() =>
        repository.updateHabit(id, (habit, logs) => {
          if (
            startsOn !== habitStart(habit) &&
            logs.some((log) => log.habit_id === id && log.date < startsOn)
          ) {
            throw new Error("Start date can’t be after your first check-in.");
          }
          return updatedHabit(habit, config, currentDate, startsOn);
        }),
      );
      notify("Habit updated.");
      return;
    }
    const habit: Habit = {
      ...config,
      id: crypto.randomUUID(),
      created_on: currentDate,
      starts_on: startsOn,
      archived_on: null,
      history: [habitVersion(config, startsOn)],
      user_id: null,
    };
    await mutate(() => repository.saveHabit(habit));
    notify("Habit created.");
  }
  async function record(habit: Habit, value: number) {
    if (!Number.isFinite(value) || value < 0 || value > 100000)
      throw new Error("Enter a number between 0 and 100,000.");
    const existing = logFor(data.logs, habit.id, selectedDate),
      config = configOn(habit, selectedDate);
    const log: HabitLog = {
      id: existing?.id ?? crypto.randomUUID(),
      habit_id: habit.id,
      date: selectedDate,
      value,
      target: existing?.target ?? config.target,
      metric: existing?.metric ?? config.metric,
      unit: existing?.unit ?? config.unit,
      user_id: null,
    };
    const reachedTarget = isComplete(log);
    const earned = !isComplete(existing) && reachedTarget;
    await mutate(() => repository.saveLog(log));
    if (earned) {
      setCelebrate(true);
      notify("+20 XP for reaching your target.");
    } else if (log.metric !== "check" && !reachedTarget) {
      notify(
        `Saved: ${log.value} of ${log.target} ${log.unit}. A green check appears when you reach your target.`,
      );
    } else {
      notify("Progress saved.");
    }
  }
  async function archiveHabit(habit: Habit) {
    const periods = habit.inactive_periods ?? [];
    const inactive_periods = habit.archived_on
      ? periods.map((p) => (p.until ? p : { ...p, until: currentDate }))
      : [...periods, { from: currentDate, until: null }];
    const changed = {
      archived_on: habit.archived_on ? null : currentDate,
      inactive_periods,
    };
    await mutate(() =>
      repository.updateHabit(habit.id, (latest) => ({ ...latest, ...changed })),
    );
    notify(
      habit.archived_on
        ? "Habit restored."
        : "Habit archived. Your history and XP are still available.",
      () => {
        void mutate(() =>
          repository.updateHabit(habit.id, (latest) => ({
            ...latest,
            archived_on: habit.archived_on,
            inactive_periods: habit.inactive_periods,
          })),
        ).catch(() => {});
        setToast(null);
      },
    );
  }
  function openConfirmation(next: Confirmation) {
    setConfirmationError("");
    setConfirmation(next);
  }
  async function confirmChange() {
    if (!confirmation) return;
    setConfirmationError("");
    try {
      if (confirmation.kind === "delete-habit") {
        await mutate(() => repository.deleteHabit(confirmation.habit.id));
        notify("Habit deleted.");
      } else {
        if (!repository.resetDemo) return;
        await mutate(repository.resetDemo);
        setTaskTitle("");
        setTaskDate(currentDate);
        setSelectedDate(currentDate);
        notify("Demo reset to sample data.");
      }
      setConfirmation(null);
    } catch (e) {
      setConfirmationError(
        e instanceof Error ? e.message : "Could not save the change. Please try again.",
      );
    }
  }
  async function addTask(e: FormEvent) {
    e.preventDefault();
    const title = taskTitle.trim();
    if (!title || !taskDate || busy) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title,
      date: taskDate,
      completed_at: null,
      deleted_at: null,
      user_id: null,
    };
    try {
      await mutate(() => repository.saveTask(task));
      setTaskTitle("");
      notify("Task added.");
    } catch {
      /* Keep the draft. */
    }
  }
  async function toggleTask(task: Task) {
    await mutate(() =>
      repository.saveTask({
        ...task,
        completed_at: task.completed_at ? null : new Date().toISOString(),
      }),
    );
  }
  async function deleteTask(task: Task) {
    await mutate(() =>
      repository.saveTask({ ...task, deleted_at: new Date().toISOString() }),
    );
    notify("Task deleted.", () => {
      void mutate(() => repository.saveTask(task)).catch(() => {});
      setToast(null);
    });
  }
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([serializeBackup(data)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `dinohabits-${repository.mode}-${currentDate}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Backup exported. Keep it somewhere safe.");
  }
  async function readImport(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 10000000) throw new Error("The file exceeds the 10 MB limit.");
      setImporting(parseBackup(await file.text()));
      setSettings(false);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not read the backup file.");
    }
  }
  async function startExamples() {
    const starters = createStarterData(currentDate);
    try {
      await mutate(async () => {
        for (const h of starters.habits)
          await repository.saveHabit({ ...h, id: crypto.randomUUID() });
      });
      notify("Three example habits added. You can edit their targets.");
    } catch {
      /* Show mutation error. */
    }
  }

  const xp = xpTotal(data.logs),
    pet = petProgress(xp),
    week = weeklyProgress(data, currentDate),
    weekly = week.total;
  const fullDate = dateLabel(currentDate, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const dates = dateRange(weekStart(selectedDate), 7);
  const habitsToday = data.habits.filter((h) => scheduledOn(h, selectedDate));
  const daily = dayStats(data, selectedDate);
  const visibleTasks = data.tasks.filter((t) => !t.deleted_at);
  const tasksToday = visibleTasks.filter(
    (t) => t.date === selectedDate && !t.completed_at,
  );
  const overdue = visibleTasks.filter((t) => t.date < selectedDate && !t.completed_at);
  const doneTasks = visibleTasks.filter((t) => !!t.completed_at);
  const upcomingTasks = visibleTasks
    .filter((t) => t.date > selectedDate && !t.completed_at)
    .sort((a, b) => a.date.localeCompare(b.date));
  const titles = {
    today:
      selectedDate === currentDate
        ? "Make room for a little progress."
        : "A little look back.",
    habits: "Good habits, your way.",
    insights: "Look how far you’ve come.",
    dino: "Meet your growing companion.",
  };

  function renderHabit(habit: Habit, management = false) {
    const c = configOn(habit, management ? currentDate : selectedDate),
      Icon = HABIT_ICONS[c.icon],
      log = logFor(data.logs, habit.id, selectedDate),
      done = isComplete(log);
    const count =
      c.schedule === "weekly" ? weeklyCount(habit.id, data.logs, selectedDate) : 0;
    const target = log?.target ?? c.target,
      metric = log?.metric ?? c.metric,
      unit = log?.unit ?? c.unit;
    return (
      <article
        key={habit.id}
        className={`habit-row ${done && !management ? "is-done" : ""}`}
      >
        <div className={`habit-icon tone-${c.color}`}>
          <Icon size={23} strokeWidth={1.8} />
        </div>
        <div className="habit-info">
          <h3>{management ? habit.name : c.name}</h3>
          <div className="habit-meta">
            <span>
              <MetricIcon metric={metric} />
              {metric === "check" ? "1 check-in" : `${target} ${unit}`}
            </span>
            <span className="meta-dot" />
            <span>{scheduleLabel(c)}</span>
          </div>
          {c.schedule === "weekly" && !management && (
            <div className="weekly-mini">
              <div className="session-dots">
                {Array.from({ length: c.times_per_week }, (_, i) => (
                  <i key={i} className={i < count ? "filled" : ""} />
                ))}
              </div>
              <span>
                {count}/{c.times_per_week} sessions this week
                {count >= c.times_per_week ? " · Goal reached!" : ""}
              </span>
            </div>
          )}
        </div>
        {management ? (
          <div className="row-actions">
            {!habit.archived_on && (
              <IconButton
                className="icon-button"
                tooltip="Edit habit"
                aria-label={`Edit ${habit.name}`}
                disabled={busy}
                onClick={() => setHabitForm(habit)}
              >
                <Pencil size={17} />
              </IconButton>
            )}
            <IconButton
              className="icon-button"
              tooltip={habit.archived_on ? "Restore habit" : "Archive habit"}
              aria-label={`${habit.archived_on ? "Restore" : "Archive"} ${habit.name}`}
              disabled={busy}
              onClick={() => void archiveHabit(habit).catch(() => {})}
            >
              {habit.archived_on ? <RotateCcw size={18} /> : <Archive size={18} />}
            </IconButton>
            <IconButton
              className="icon-button delete-habit-button"
              tooltip="Delete habit"
              aria-label={`Delete ${habit.name}`}
              aria-haspopup="dialog"
              disabled={busy}
              onClick={() => openConfirmation({ kind: "delete-habit", habit })}
            >
              <Trash2 size={17} />
            </IconButton>
          </div>
        ) : (
          <IconButton
            className={`complete-button ${done ? "checked" : ""}`}
            tooltip={
              metric === "check"
                ? done
                  ? "Undo check-in"
                  : "Mark complete"
                : done
                  ? "Edit progress"
                  : "Log progress"
            }
            disabled={busy}
            aria-label={`${done ? "Edit progress for" : "Log"} ${c.name}`}
            aria-pressed={done}
            onClick={() => {
              if (metric === "check") void record(habit, done ? 0 : 1).catch(() => {});
              else setRecording(habit);
            }}
          >
            {done ? (
              <Check size={20} strokeWidth={2.5} />
            ) : metric === "check" ? (
              <span className="empty-check" />
            ) : (
              <Plus size={20} />
            )}
          </IconButton>
        )}
      </article>
    );
  }
  function renderTask(task: Task) {
    return (
      <div className={`task-row ${task.completed_at ? "task-done" : ""}`} key={task.id}>
        <button
          className={`task-check ${task.completed_at ? "checked" : ""}`}
          disabled={busy}
          onClick={() => void toggleTask(task).catch(() => {})}
          aria-label={`${task.completed_at ? "Reopen" : "Complete"} ${task.title}`}
          aria-pressed={!!task.completed_at}
        >
          {task.completed_at ? <Check size={14} /> : null}
        </button>
        <button
          className="task-title"
          disabled={busy}
          onClick={() => setEditingTask(task)}
          aria-label={`Edit task ${task.title}`}
        >
          {task.title}
        </button>
        {task.date !== selectedDate && (
          <span className="task-date">
            {dateLabel(task.date, { day: "numeric", month: "short" })}
          </span>
        )}
        <IconButton
          className="icon-button task-delete"
          tooltip="Delete task"
          aria-label={`Delete ${task.title}`}
          disabled={busy}
          onClick={() => void deleteTask(task).catch(() => {})}
        >
          <Trash2 size={16} />
        </IconButton>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <a
          className="brand"
          href={repository.mode === "demo" ? "/?demo=1" : "/"}
          aria-label="DinoHabits home"
        >
          <img src="/favicon.svg" alt="" />
          <span>
            dino<span className="brand-light">habits</span>
            <span className="brand-dot">.</span>
          </span>
        </a>
        <div className="sidebar-caption">YOUR LITTLE EVERYDAY</div>
        <nav aria-label="Main navigation">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${page === id ? "active" : ""}`}
              aria-current={page === id ? "page" : undefined}
              onClick={() => setPage(id)}
            >
              <Icon size={21} strokeWidth={1.8} />
              <span>{label}</span>
              {id === "dino" && <span className="nav-level">Lv.{pet.level}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <Sprout className="sidebar-note-icon" size={21} aria-hidden="true" />
          <p>
            Small steps.
            <br />
            Big growth.
          </p>
          <span>
            Progress takes practice.
            <br />
            You can always start again.
          </span>
        </div>
        <div className="sidebar-footer">
          <time className="today-date" dateTime={currentDate}>
            {fullDate}
          </time>
          <div className="sidebar-utilities">
            <span
              className={`storage-indicator ${repository.mode === "demo" ? "demo-indicator" : ""}`}
            />
            <span>
              {repository.mode === "demo" ? "Demo workspace" : "Saved on this device"}
            </span>
            <IconButton
              className="icon-button"
              tooltip="Settings"
              aria-label="Open settings"
              onClick={() => setSettings(true)}
            >
              <Settings2 size={18} />
            </IconButton>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <main id="main" className="main-content">
          {repository.resetDemo && (
            <div className="demo-banner">
              <Sparkles size={16} aria-hidden="true" />
              <span>Demo mode · Sample data is stored separately on this device.</span>
              <div className="demo-banner-actions">
                <button
                  className="button secondary small"
                  aria-haspopup="dialog"
                  disabled={busy}
                  onClick={() => openConfirmation({ kind: "reset-demo" })}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset demo
                </button>
                <a className="text-button" href="/">
                  My workspace <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                {page === "today"
                  ? "LET’S GROW, ONE DAY AT A TIME"
                  : page === "habits"
                    ? "BUILD YOUR OWN RHYTHM"
                    : page === "insights"
                      ? "PROGRESS, NOT PERFECTION"
                      : "A LITTLE FRIEND FOR THE JOURNEY"}
              </p>
              <h1>{titles[page]}</h1>
              {page === "today" && (
                <p className="mobile-header-date">
                  {selectedDate !== currentDate && <span>Today · </span>}
                  <time className="today-date" dateTime={currentDate}>
                    {fullDate}
                  </time>
                </p>
              )}
              <p className="page-subtitle">
                {page === "today"
                  ? "Make time for your habits and plan what matters today."
                  : page === "habits"
                    ? "Set targets and schedules that fit your routine."
                    : page === "insights"
                      ? "See your progress over time and revisit past check-ins."
                      : "Reach habit targets to help Dino grow."}
              </p>
            </div>
            {page === "today" || page === "habits" ? (
              <button
                className="button primary"
                disabled={busy || !loaded || !!error}
                onClick={() => setHabitForm("new")}
              >
                <Plus size={18} />
                New habit
              </button>
            ) : null}
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={20} />
              <span>{error} Check that this site can use browser storage.</span>
              <button className="button small" onClick={() => void reload()}>
                Try again
              </button>
            </div>
          )}
          {!loaded ? (
            <div className="loading-state">
              <LoaderCircle className="spin" size={25} />
              <p>Loading your workspace…</p>
            </div>
          ) : error && !data.habits.length ? null : (
            <>
              {page === "today" && (
                <>
                  <div className="dashboard-top">
                    <section className="pet-hero">
                      <div className="pet-hero-copy">
                        <div className="live-label">
                          <span />
                          YOUR GROWING COMPANION
                        </div>
                        <h2>{xp === 0 ? "A little beginning." : "Growing together."}</h2>
                        <p>
                          {xp === 0
                            ? "Complete habits to earn XP and help Dino hatch."
                            : "Dino grows as you reach your habit targets."}
                        </p>
                        <button className="pet-link" onClick={() => setPage("dino")}>
                          Say hi to Dino <ArrowUpRight size={16} />
                        </button>
                        <div className="pet-xp">
                          <div>
                            <span className="level-badge">
                              <Zap size={13} fill="currentColor" />
                              Level {pet.level}
                            </span>
                            <span>{pet.current} / 100 XP</span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${pet.current}%` }}
                            />
                          </div>
                          <span className="xp-note">
                            {pet.next} XP to the next little adventure
                          </span>
                        </div>
                      </div>
                      <Dino xp={xp} celebrate={celebrate} />
                      <div className="floating-pet-label">
                        <span className="status-dot" />
                        {pet.names[pet.stage]}
                      </div>
                    </section>
                    <div className="weekly-summary card">
                      <div className="section-heading">
                        <span className="eyebrow">THIS WEEK</span>
                        <div className="habit-header-actions">
                          <IconButton
                            className="icon-button info-button"
                            tooltip="How weekly goals are calculated"
                            aria-label="How weekly goals are calculated"
                            aria-haspopup="dialog"
                            onClick={() => setShowWeeklyInfo(true)}
                          >
                            <Info size={19} />
                          </IconButton>
                        </div>
                      </div>
                      <div
                        className="progress-ring"
                        style={
                          {
                            "--progress": `${weekly.percent}%`,
                          } as CSSProperties
                        }
                      >
                        <div>
                          <strong>
                            {weekly.percent}
                            <small>%</small>
                          </strong>
                          <span>of your goals</span>
                        </div>
                      </div>
                      <p>
                        {weekly.planned ? (
                          <>
                            <strong>{weekly.completed}</strong> of {weekly.planned} habit
                            targets
                          </>
                        ) : (
                          "No goals this week"
                        )}
                      </p>
                      <button className="text-button" onClick={() => setPage("insights")}>
                        View insights <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="daily-layout">
                    <section className="card habits-card">
                      <div className="section-heading">
                        <div>
                          <h2>
                            Your habits{" "}
                            <span className="count-pill">
                              {daily.completed}/{daily.planned}
                            </span>
                          </h2>
                          <p className="muted">
                            {selectedDate === currentDate
                              ? "Habits scheduled for today."
                              : dateLabel(selectedDate, {
                                  weekday: "long",
                                  day: "numeric",
                                  month: "long",
                                })}
                          </p>
                        </div>
                        <div className="habit-header-actions">
                          <IconButton
                            className="icon-button info-button"
                            tooltip="How habit tracking works"
                            aria-label="How habit tracking works"
                            aria-haspopup="dialog"
                            onClick={() => setShowHabitInfo(true)}
                          >
                            <Info size={19} />
                          </IconButton>
                          <label className="date-picker-button" title="Choose a date">
                            <CalendarDays size={18} />
                            <input
                              aria-label="Choose a habit date"
                              type="date"
                              value={selectedDate}
                              max={currentDate}
                              onChange={(e) => {
                                if (e.target.value && e.target.value <= currentDate)
                                  setSelectedDate(e.target.value);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="week-picker">
                        <IconButton
                          className="icon-button"
                          tooltip="Previous week"
                          tooltipAlign="start"
                          aria-label="Previous week"
                          onClick={() => setSelectedDate(shiftDate(selectedDate, -7))}
                        >
                          <ChevronLeft size={17} />
                        </IconButton>
                        {dates.map((d) => (
                          <button
                            key={d}
                            disabled={d > currentDate}
                            className={`day-button ${d === selectedDate ? "selected" : ""} ${d === currentDate ? "is-today" : ""}`}
                            aria-label={dateLabel(d, {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                            })}
                            aria-pressed={d === selectedDate}
                            onClick={() => setSelectedDate(d)}
                          >
                            <span>
                              {
                                ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                                  dayOfWeek(d)
                                ]
                              }
                            </span>
                            <strong>{Number(d.slice(-2))}</strong>
                            <i
                              className={
                                dayStats(data, d).completed ? "has-activity" : ""
                              }
                            />
                          </button>
                        ))}
                        <IconButton
                          className="icon-button"
                          tooltip="Next week"
                          disabled={shiftDate(weekStart(selectedDate), 7) > currentDate}
                          aria-label="Next week"
                          onClick={() =>
                            setSelectedDate((d) => {
                              const next = shiftDate(d, 7);
                              return next > currentDate ? currentDate : next;
                            })
                          }
                        >
                          <ChevronRight size={17} />
                        </IconButton>
                      </div>
                      {selectedDate !== currentDate && (
                        <button
                          className="text-button back-today"
                          onClick={() => setSelectedDate(currentDate)}
                        >
                          Back to today
                        </button>
                      )}
                      <div className="habit-list">
                        {habitsToday.map((h) => renderHabit(h))}
                      </div>
                      {!habitsToday.length && (
                        <div className="empty-state">
                          <span className="empty-icon">
                            <Leaf size={26} />
                          </span>
                          <h3>
                            {data.habits.length
                              ? "A little breathing room."
                              : "Your first small step."}
                          </h3>
                          <p>
                            {data.habits.length
                              ? "No habits are scheduled for this date."
                              : "Create a habit or get started with study, running, and reading."}
                          </p>
                          {!data.habits.length && (
                            <button
                              className="button secondary"
                              disabled={busy}
                              onClick={() => void startExamples()}
                            >
                              Add 3 example habits
                            </button>
                          )}
                        </div>
                      )}
                      <div className="card-footer-note">
                        <Zap size={14} />
                        <span>+20 XP per completed target, once per habit per day</span>
                      </div>
                    </section>
                    <section className="card tasks-card">
                      <div className="section-heading">
                        <div>
                          <h2>
                            Daily to-do{" "}
                            <span className="count-pill neutral">
                              {tasksToday.length}
                            </span>
                          </h2>
                          <p className="muted">
                            Keep track of what you want to get done.
                          </p>
                        </div>
                        <CircleCheck size={21} className="muted" />
                      </div>
                      <form className="task-add" onSubmit={(e) => void addTask(e)}>
                        <input
                          aria-label="New task"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          placeholder="What do you need to do?"
                          maxLength={200}
                          required
                          disabled={busy}
                        />
                        <IconButton
                          aria-label="Add task"
                          tooltip="Add task"
                          type="submit"
                          disabled={busy || !taskTitle.trim()}
                        >
                          <Plus size={20} />
                        </IconButton>
                        <label
                          className="task-add-date"
                          onMouseDown={(event) => {
                            const input = taskDateInput.current;
                            if (
                              event.button === 0 &&
                              input &&
                              !input.disabled &&
                              canOpenDatePicker(input)
                            ) {
                              event.preventDefault();
                            }
                          }}
                          onClick={(event) => {
                            const input = taskDateInput.current;
                            if (!input || input.disabled) return;
                            if (canOpenDatePicker(input)) {
                              try {
                                if (
                                  event.detail > 0 &&
                                  document.activeElement === input
                                ) {
                                  input.blur();
                                }
                                input.showPicker();
                                event.preventDefault();
                                return;
                              } catch {
                                // Fall back to the browser's default date control.
                              }
                            }
                            if (document.activeElement !== input) input.focus();
                          }}
                        >
                          Due date
                          <input
                            ref={taskDateInput}
                            aria-label="New task date"
                            type="date"
                            required
                            value={taskDate}
                            onChange={(e) => setTaskDate(e.target.value)}
                            disabled={busy}
                          />
                        </label>
                      </form>
                      {tasksToday.length ? (
                        <div className="tasks-list">{tasksToday.map(renderTask)}</div>
                      ) : (
                        <div className="task-empty">
                          <CircleCheck size={25} />
                          <p>
                            {visibleTasks.some(
                              (t) => t.date === selectedDate && t.completed_at,
                            )
                              ? "All tasks for this date are done."
                              : "No tasks for this date."}
                          </p>
                          <span>Add a task to get started.</span>
                        </div>
                      )}
                      {overdue.length > 0 && (
                        <div className="overdue-section">
                          <div className="overdue-heading">
                            <span>
                              Overdue <b>{overdue.length}</b>
                            </span>
                            <span>Complete, reschedule, or delete.</span>
                          </div>
                          {overdue.map(renderTask)}
                        </div>
                      )}
                      {upcomingTasks.length > 0 && (
                        <details className="upcoming-section">
                          <summary className="task-disclosure">
                            <ChevronRight size={15} aria-hidden="true" />
                            Upcoming ({upcomingTasks.length})
                          </summary>
                          {upcomingTasks.map(renderTask)}
                        </details>
                      )}
                      {doneTasks.length > 0 && (
                        <>
                          <button
                            className="task-disclosure"
                            onClick={() => setShowCompleted(!showCompleted)}
                            aria-expanded={showCompleted}
                          >
                            <ChevronRight size={15} aria-hidden="true" />
                            Completed ({doneTasks.length})
                          </button>
                          {showCompleted && doneTasks.map(renderTask)}
                        </>
                      )}
                      <div className="card-footer-note">
                        <span>Earn XP by completing habit targets.</span>
                      </div>
                    </section>
                  </div>
                </>
              )}
              {page === "habits" && (
                <>
                  <div className="habit-management-top">
                    <div className="segment">
                      <button
                        className={!showArchived ? "selected" : ""}
                        onClick={() => setShowArchived(false)}
                      >
                        Active{" "}
                        <span>{data.habits.filter((h) => !h.archived_on).length}</span>
                      </button>
                      <button
                        className={showArchived ? "selected" : ""}
                        onClick={() => setShowArchived(true)}
                      >
                        Archived{" "}
                        <span>{data.habits.filter((h) => h.archived_on).length}</span>
                      </button>
                    </div>
                    <p className="muted">Choose targets you can reach consistently.</p>
                  </div>
                  <section className="card managed-habits">
                    {data.habits
                      .filter((h) => !!h.archived_on === showArchived)
                      .map((h) => renderHabit(h, true))}
                    {!data.habits.filter((h) => !!h.archived_on === showArchived)
                      .length && (
                      <div className="empty-state">
                        <Archive size={28} />
                        <h3>
                          {showArchived
                            ? "No archived habits."
                            : "Make a little space for growth."}
                        </h3>
                        <p>
                          {showArchived
                            ? "Your history and XP remain available after archiving."
                            : "Create a habit that fits your routine."}
                        </p>
                        {!showArchived && (
                          <button
                            className="button primary"
                            onClick={() => setHabitForm("new")}
                          >
                            <Plus size={17} />
                            Create your first habit
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                  <div className="gentle-note">
                    <Sparkles size={19} />
                    <p>Edit targets or archive habits as your routine changes.</p>
                  </div>
                </>
              )}
              {page === "insights" && (
                <Suspense
                  fallback={
                    <div className="loading-state">
                      <LoaderCircle className="spin" />
                      Loading insights…
                    </div>
                  }
                >
                  <Insights data={data} date={currentDate} />
                </Suspense>
              )}
              {page === "dino" && <MyDino xp={xp} celebrate={celebrate} />}
            </>
          )}
          <footer className="page-footer">
            <span>Made for your own pace.</span>
            <span>
              DinoHabits <span className="footer-dot">·</span>{" "}
              {repository.mode === "demo" ? "Demo data" : "Local-first"}{" "}
              <span className="footer-dot">·</span> Jakarta time
            </span>
          </footer>
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <div className="mobile-nav-tabs">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={page === id ? "active" : ""}
              aria-current={page === id ? "page" : undefined}
              onClick={() => setPage(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
          <button aria-label="Open settings" onClick={() => setSettings(true)}>
            <Settings2 size={20} />
            <span>Settings</span>
          </button>
        </div>
      </nav>
      {toast && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          <span>{toast.text}</span>
          {toast.undo && (
            <button onClick={toast.undo} disabled={busy}>
              Undo
            </button>
          )}
          <button
            className="toast-close"
            aria-label="Dismiss message"
            onClick={() => setToast(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {habitForm && (
        <HabitForm
          habit={habitForm === "new" ? undefined : habitForm}
          currentDate={currentDate}
          busy={busy}
          onSave={saveHabit}
          onClose={() => setHabitForm(null)}
        />
      )}
      {recording && (
        <RecordModal
          habit={recording}
          log={logFor(data.logs, recording.id, selectedDate)}
          date={selectedDate}
          busy={busy}
          onClose={() => setRecording(null)}
          onSave={(value) => record(recording, value)}
        />
      )}
      {editingTask && (
        <TaskModal
          task={editingTask}
          busy={busy}
          onClose={() => setEditingTask(null)}
          onSave={async (task) => {
            await mutate(() => repository.saveTask(task));
            notify("Task updated.");
          }}
        />
      )}
      {showHabitInfo && (
        <Modal title="How habit tracking works" onClose={() => setShowHabitInfo(false)}>
          <div className="guide-content">
            <p>
              <strong className="guide-highlight">Tap +</strong> to enter an amount or
              duration. Tap it again to see or edit what you saved.
            </p>
            <p>
              For a <strong className="guide-highlight">checklist habit</strong> like
              making your bed, tap the <strong>empty square</strong> next to its name when
              you’re done. A green check appears right away.
            </p>
            <div className="guide-example">
              <strong>Example</strong>
              <p>
                If your run target is <strong>3 km</strong> and you log{" "}
                <strong>2 km</strong>, your progress is saved and the <strong>+</strong>{" "}
                stays.
              </p>
              <p>
                Reach <strong>3 km</strong> to see the{" "}
                <strong className="guide-highlight">green check</strong> and earn{" "}
                <strong>20 XP</strong>.
              </p>
            </div>
          </div>
        </Modal>
      )}
      {showWeeklyInfo && (
        <Modal
          title="How weekly goals are calculated"
          onClose={() => setShowWeeklyInfo(false)}
        >
          <div className="guide-content">
            <p className="muted">
              {dateLabel(week.start, { weekday: "long", day: "numeric", month: "long" })}
              {" – "}
              {dateLabel(week.end, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            {weekly.planned > 0 ? (
              <table className="weekly-detail-table">
                <thead>
                  <tr>
                    <th scope="col">Habit</th>
                    <th scope="col">Completed / Target</th>
                  </tr>
                </thead>
                <tbody>
                  {week.habits.map((habit) => (
                    <tr key={habit.id}>
                      <th scope="row">{habit.name}</th>
                      <td>
                        {habit.completed}/{habit.planned}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    <td>
                      {weekly.completed}/{weekly.planned} ({weekly.percent}%)
                    </td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <p>No goals this week.</p>
            )}
            <p>
              Percentage = completed targets ÷ total targets × 100%. The total covers the
              full week, including upcoming days.
            </p>
            <p>
              Daily and fixed-day habits count each scheduled day while the habit is
              active. Flexible habits count their weekly session target, up to the number
              of active days available.
            </p>
            <div className="guide-example">
              <strong>Example</strong>
              <p>
                <strong className="guide-highlight">Study</strong> and{" "}
                <strong className="guide-highlight">Read</strong> start on Wednesday, so
                each has <strong>5 targets</strong> through Sunday.
              </p>
              <p>
                <strong className="guide-highlight">Run</strong> has a goal of{" "}
                <strong>3 sessions</strong> on any day that week. If you complete each
                habit once:
              </p>
              <div className="weekly-example-calculation">
                <p>
                  Completed: 1 + 1 + 1 = <strong>3</strong>
                </p>
                <p>
                  Total targets: 5 + 5 + 3 = <strong>13</strong>
                </p>
                <p>
                  Percentage: 3 ÷ 13 × 100% ≈ <strong>23%</strong>
                </p>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {settings && (
        <Modal title="Your space, your settings" onClose={() => setSettings(false)}>
          <div className="settings-content">
            <div className="setting-row">
              <div>
                <h3>Appearance</h3>
                <p className="muted">The theme also applies to Dino and your charts.</p>
              </div>
              <label className="theme-switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={theme === "dark"}
                  onChange={toggleTheme}
                />
                <span className="theme-switch-track" aria-hidden="true">
                  <span className="theme-switch-thumb">
                    {theme === "dark" ? <Moon size={13} /> : <Sun size={13} />}
                  </span>
                </span>
                Dark mode
              </label>
            </div>
            <div className="storage-note">
              <Download size={20} />
              <div>
                <h3>Data stays on this browser</h3>
                <p>
                  Export a backup before switching browsers or clearing site data.
                  Importing replaces the workspace on the receiving browser.
                </p>
              </div>
            </div>
            <div className="backup-buttons">
              <button
                className="button secondary"
                onClick={exportData}
                disabled={!loaded || busy || !!error}
              >
                <Download size={17} />
                Export backup
              </button>
              <button
                className="button secondary"
                onClick={() => fileInput.current?.click()}
                disabled={busy || !repository.replace}
              >
                <Upload size={17} />
                Import backup
              </button>
            </div>
            <div className="setting-row demo-setting">
              <div>
                <h3>
                  {repository.mode === "demo"
                    ? "Back to your workspace"
                    : "Explore the demo"}
                </h3>
                <p className="muted">The demo uses its own sample data.</p>
              </div>
              <a
                className="icon-button"
                href={repository.mode === "demo" ? "/" : "/?demo=1"}
                aria-label={
                  repository.mode === "demo" ? "Open your workspace" : "Open demo"
                }
              >
                <ExternalLink size={19} />
              </a>
            </div>
            <div className="rules-note">
              <h3>
                <CircleHelp size={17} />
                How growth works
              </h3>
              <p>
                A completed habit target earns 20 XP, once per habit per day. Every 100 XP
                earns a level. Editing or undoing a check-in updates your XP.
              </p>
              <p>
                Flexible habits count one session per day. Weeks start on Monday and use
                Jakarta time. Your theme preference is saved in this browser.
              </p>
            </div>
          </div>
        </Modal>
      )}
      {confirmation && (
        <Modal
          title={
            confirmation.kind === "delete-habit"
              ? "Delete this habit?"
              : "Reset the demo?"
          }
          onClose={() => setConfirmation(null)}
        >
          <p className="muted">
            {confirmation.kind === "delete-habit" ? (
              <>
                <strong>{confirmation.habit.name}</strong> and all its check-ins will be
                permanently deleted. Dino’s XP will be recalculated.
              </>
            ) : (
              "This replaces your demo habits, tasks, and history with the original sample data."
            )}
          </p>
          {confirmationError && (
            <p className="confirmation-error" role="alert">
              {confirmationError}
            </p>
          )}
          <div className="backup-buttons">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setConfirmation(null)}
            >
              Cancel
            </button>
            <button
              className="button destructive"
              disabled={busy}
              onClick={() => void confirmChange()}
            >
              {confirmation.kind === "delete-habit" ? "Delete habit" : "Reset demo"}
            </button>
          </div>
        </Modal>
      )}
      <input
        type="file"
        accept="application/json,.json"
        hidden
        ref={fileInput}
        aria-label="Backup file"
        onChange={(e) => {
          void readImport(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {importing && (
        <Modal title="Import this backup?" onClose={() => setImporting(null)}>
          <p className="muted">
            This backup contains {importing.habits.length} habits, {importing.logs.length}{" "}
            activity logs, and {importing.tasks.filter((t) => !t.deleted_at).length}{" "}
            tasks.
          </p>
          <div className="import-warning">
            <AlertCircle size={20} />
            <p>
              Importing replaces this browser’s{" "}
              {repository.mode === "demo" ? "demo" : "local"} workspace. Export your
              current data first if you want to keep it.
            </p>
          </div>
          <div className="backup-buttons">
            <button className="button secondary" onClick={exportData}>
              Export current data
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={() => {
                void mutate(async () => {
                  await repository.replace!(importing);
                })
                  .then(() => {
                    setImporting(null);
                    notify("Backup imported.");
                  })
                  .catch(() => {});
              }}
            >
              Replace and import
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
