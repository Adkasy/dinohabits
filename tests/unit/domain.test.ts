import { describe, expect, it } from "vitest";
import {
  activeOn,
  configOn,
  createStarterData,
  habitStart,
  habitVersion,
  isComplete,
  petProgress,
  scheduledOn,
  shiftDate,
  today,
  updatedHabit,
  weeklyStats,
  weekStart,
  xpTotal,
  type HabitLog,
} from "../../src/domain";
import { parseBackup, serializeBackup } from "../../src/backup";

describe("Calendar and scheduling", () => {
  it("uses Jakarta dates at midnight boundaries", () => {
    expect(today(new Date("2026-11-24T16:59:59Z"))).toBe("2026-11-24");
    expect(today(new Date("2026-11-24T17:00:00Z"))).toBe("2026-11-25");
  });
  it("starts weeks on Monday and crosses month/year boundaries correctly", () => {
    expect(weekStart("2026-11-29")).toBe("2026-11-23");
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("respects creation, selected weekdays, and archival periods after restoration", () => {
    const habit = createStarterData("2026-11-23").habits[0];
    habit.schedule = "days";
    habit.days = [1, 3];
    habit.history = [habitVersion(habit, habit.created_on)];
    expect(scheduledOn(habit, "2026-11-22")).toBe(false);
    expect(scheduledOn(habit, "2026-11-23")).toBe(true);
    expect(scheduledOn(habit, "2026-11-24")).toBe(false);
    habit.inactive_periods = [{ from: "2026-11-24", until: "2026-11-27" }];
    expect(activeOn(habit, "2026-11-25")).toBe(false);
    expect(activeOn(habit, "2026-11-28")).toBe(true);
  });
  it("applies schedule edits next Monday without rewriting the previous week", () => {
    const habit = createStarterData("2026-11-23").habits[0];
    const updated = updatedHabit(
      habit,
      { ...habit, schedule: "weekly", times_per_week: 2, target: 15 },
      "2026-11-25",
    );
    expect(configOn(updated, "2026-11-24").target).toBe(30);
    expect(configOn(updated, "2026-11-25").target).toBe(15);
    expect(configOn(updated, "2026-11-29").schedule).toBe("daily");
    expect(configOn(updated, "2026-11-30").schedule).toBe("weekly");
  });
  it("uses the first habit configuration before registration and keeps scheduled edits", () => {
    const habit = createStarterData("2026-11-23").habits[0];
    const scheduled = updatedHabit(
      habit,
      { ...habit, schedule: "weekly", times_per_week: 2, target: 15 },
      "2026-11-25",
    );
    const backdated = updatedHabit(
      scheduled,
      configOn(scheduled, "2026-11-25"),
      "2026-11-25",
      "2026-11-20",
    );
    expect(backdated.created_on).toBe("2026-11-23");
    expect(habitStart(backdated)).toBe("2026-11-20");
    expect(scheduledOn(backdated, "2026-11-19")).toBe(false);
    expect(scheduledOn(backdated, "2026-11-20")).toBe(true);
    expect(configOn(backdated, "2026-11-20")).toMatchObject({
      target: 30,
      schedule: "daily",
    });
    expect(configOn(backdated, "2026-11-25")).toMatchObject({
      target: 15,
      schedule: "daily",
    });
    expect(configOn(backdated, "2026-11-30").schedule).toBe("weekly");
  });
});

describe("Progress and XP", () => {
  it("does not award XP for partial progress, tasks, or repeated saves", () => {
    const data = createStarterData("2026-11-23");
    const h = data.habits[0];
    const log: HabitLog = {
      id: "log-1",
      habit_id: h.id,
      date: "2026-11-25",
      value: 15,
      target: 30,
      metric: "duration",
      unit: "menit",
      user_id: null,
    };
    expect(xpTotal([log])).toBe(0);
    log.value = 30;
    expect(xpTotal([log])).toBe(20);
    log.value = 60;
    expect(xpTotal([log])).toBe(20);
    log.value = 0;
    expect(xpTotal([log])).toBe(0);
    expect(xpTotal(data.logs)).toBe(0);
  });
  it("uses each saved target snapshot rather than a subsequently edited target", () => {
    const log: HabitLog = {
      id: "l",
      habit_id: "h",
      date: "2026-11-23",
      value: 15,
      target: 30,
      metric: "duration",
      unit: "menit",
      user_id: null,
    };
    expect(isComplete(log)).toBe(false);
    expect(isComplete({ ...log, target: 10 })).toBe(true);
  });
  it("counts weekly quotas without penalizing rest days or exceeding 100%", () => {
    const data = createStarterData("2026-11-23");
    data.habits = [data.habits[1]];
    const h = data.habits[0];
    data.logs = [23, 24, 25, 26].map((n) => ({
      id: `log-${n}`,
      habit_id: h.id,
      date: `2026-11-${n}`,
      value: 3,
      target: 3,
      metric: "count",
      unit: "km",
      user_id: null,
    }));
    expect(weeklyStats(data, "2026-11-27")).toEqual({
      planned: 3,
      completed: 3,
      percent: 100,
    });
  });
  it("handles pet evolution boundaries", () => {
    expect(petProgress(0)).toMatchObject({ level: 1, stage: 0, next: 100 });
    expect(petProgress(100)).toMatchObject({ level: 2, stage: 1, next: 100 });
    expect(petProgress(400)).toMatchObject({ level: 5, stage: 2 });
    expect(petProgress(900)).toMatchObject({ level: 10, stage: 3 });
  });
});

describe("Backup validation", () => {
  it("reads older backups and preserves a separate start date in new backups", () => {
    const data = createStarterData("2026-11-25");
    const legacy = parseBackup(serializeBackup(data)).habits[0];
    expect(habitStart(legacy)).toBe(legacy.created_on);
    data.habits[0].starts_on = "2026-11-18";
    expect(habitStart(parseBackup(serializeBackup(data)).habits[0])).toBe("2026-11-18");
    data.habits[0].starts_on = "2026-02-31";
    expect(() => parseBackup(serializeBackup(data))).toThrow("habit");
  });
  it("round-trips local data without changing activity or XP", () => {
    const data = createStarterData("2026-11-25", true);
    data.habits[0].name = "Belajar hal baru";
    data.habits[0].unit = "menit";
    data.habits[0].history[0].name = "Belajar hal baru";
    data.habits[0].history[0].unit = "menit";
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });
  it("rejects invalid files, impossible dates, and duplicate daily logs", () => {
    expect(() => parseBackup("{")).toThrow("JSON");
    expect(() => parseBackup('{"version":1}')).toThrow("DinoHabits");
    const data = createStarterData("2026-11-25", true);
    data.logs.push(data.logs[0]);
    expect(() => parseBackup(serializeBackup(data))).toThrow("duplicate");
    data.logs.pop();
    data.habits[0].created_on = "2026-02-31";
    expect(() => parseBackup(serializeBackup(data))).toThrow("habit");
  });
  it("rejects numeric corruption and references to missing habits", () => {
    const data = createStarterData("2026-11-25", true);
    data.logs[0].habit_id = "missing";
    expect(() => parseBackup(serializeBackup(data))).toThrow("activity logs");
    data.logs[0].habit_id = data.habits[0].id;
    data.logs[0].value = -1;
    expect(() => parseBackup(serializeBackup(data))).toThrow("activity logs");
  });
});
