import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createStarterData, today, shiftDate } from "../../src/domain";

async function switchTheme(page: Page, theme: "light" | "dark") {
  const control = page.getByRole("switch", { name: "Dark mode" });
  await expect(control).toHaveCount(0);
  await page.getByRole("button", { name: "Open settings" }).click();
  await control.press("Space");
  if (theme === "dark") await expect(control).toBeChecked();
  else await expect(control).not.toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await page.keyboard.press("Escape");
}

test("habit progress persists, XP is idempotent, and task completion awards no XP", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
  await expect(
    page.getByRole("heading", { name: "Your first small step." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "How weekly goals are calculated" }).click();
  const emptyWeek = page.getByRole("dialog", { name: "How weekly goals are calculated" });
  await expect(emptyWeek.getByText("No goals this week.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name").fill("Stretch");
  await page.getByRole("button", { name: "Create habit", exact: true }).click();
  await page.getByRole("button", { name: "Log Stretch", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Edit progress for Stretch" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit progress for Stretch" }).click();
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Log Stretch", exact: true }).click();
  await page.getByLabel("New task", { exact: true }).fill("Take content");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.getByRole("button", { name: "Complete Take content", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name").fill("Read");
  await page.getByRole("button", { name: "Writing icon" }).click();
  await page.getByRole("button", { name: "Teal colour" }).click();
  await page.getByLabel("Tracking method").selectOption("count");
  await expect(page.getByLabel("Tracking method")).toHaveAccessibleDescription(
    "Example: Read 10 pages, run 3 km, or drink 8 glasses of water.",
  );
  await page.getByRole("button", { name: "Create habit", exact: true }).click();
  const readRow = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Read", exact: true }),
  });
  await expect(readRow.getByText("0/10", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Log Read", exact: true }).click();
  const progress = page.getByLabel("Recorded amount");
  await expect(progress).toHaveValue("");
  await progress.pressSequentially("5");
  await expect(progress).toHaveValue("5");
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Saved: 5 of 10 pages. A green check appears when you reach your target.",
  );
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await expect(readRow.getByText("5/10", { exact: true })).toHaveCount(0);
  await expect(readRow.getByRole("button", { name: "Log Read" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByRole("button", { name: "Insights", exact: true }).click();
  const readHistory = page
    .getByRole("table", { name: "Habit history by date" })
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: "Read", exact: true }) });
  await expect(readHistory.locator("td:empty")).toHaveCount(7);
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page.getByRole("button", { name: "Log Read", exact: true }).click();
  await expect(progress).toHaveValue("5");
  await page.getByRole("button", { name: "Use target amount" }).click();
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await expect(
    readRow.getByRole("button", { name: "Edit progress for Read" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(readRow.getByText("10/10", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Edit progress for Read", exact: true }).click();
  await page.getByLabel("Recorded amount").fill("20");
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Edit Read", exact: true }).click();
  await expect(page.getByRole("button", { name: "Writing icon" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Teal colour" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("overdue tasks can be deleted and restored; future tasks keep their date", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("New task", { exact: true }).fill("Extra footage");
  await page.getByLabel("New task date").fill(shiftDate(today(), -1));
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(page.getByText("Overdue", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Delete Extra footage", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Extra footage", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Extra footage", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit task Extra footage", exact: true })
    .click();
  await page.getByLabel("Task", { exact: true }).fill("Rescheduled shoot");
  await page.getByLabel("Date", { exact: true }).fill(today());
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Rescheduled shoot" }),
  ).toBeVisible();
  await expect(page.getByText("Overdue", { exact: false })).toHaveCount(0);
});

test("backup export/import restores data and demo stays isolated", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Reset demo" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add 3 example habits" }).click();
  await expect(
    page.getByRole("heading", { name: "Study something new", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open settings", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reset demo" })).toHaveCount(0);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup", exact: true }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  await page.getByRole("button", { name: "Import backup", exact: true }).click();
  await page.getByLabel("Backup file", { exact: true }).setInputFiles(filePath!);
  await expect(page.getByRole("dialog", { name: "Import this backup?" })).toBeVisible();
  await page.getByRole("button", { name: "Replace and import", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Study something new", exact: true }),
  ).toBeVisible();
  await page.goto("/?demo=1");
  await expect(page.getByText(/Demo mode/)).toBeVisible();
  await switchTheme(page, "dark");
  await page.getByLabel("New task", { exact: true }).fill("Only in the demo");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.getByRole("button", { name: "Open settings", exact: true }).click();
  const settings = page.getByRole("dialog", { name: "Your space, your settings" });
  await expect(settings.getByRole("button", { name: "Reset demo" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  const resetButton = page
    .locator(".demo-banner")
    .getByRole("button", { name: "Reset demo" });
  await resetButton.click();
  const reset = page.getByRole("dialog", { name: "Reset the demo?" });
  await reset.getByRole("button", { name: "Cancel" }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Only in the demo" }),
  ).toBeVisible();
  await resetButton.click();
  await reset.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByRole("status")).toHaveText(/Demo reset to sample data/);
  await expect(
    page.getByRole("button", { name: "Edit task Only in the demo" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit task Buy groceries", exact: true }),
  ).toBeVisible();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Study something new", exact: true }),
  ).toBeVisible();
});

test("saved demo examples refresh once without losing edits or progress", async ({
  page,
}) => {
  const date = "2026-11-25";
  await page.clock.setFixedTime(new Date(`${date}T04:00:00Z`));
  const demoKey = "dinohabits:demo:v1";
  const localKey = "dinohabits:local:v1";
  const data = createStarterData(date, true);
  const [study, run] = data.habits;
  study.name = study.history[0].name = "Study something new";
  run.name = run.history[0].name = "Walk the dog";
  data.tasks[0].title = "Outline this week’s content";
  data.tasks[1].title = "Record a Life at 30 video";
  data.tasks[1].completed_at = `${date}T01:00:00Z`;
  data.tasks[2].title = "Pick up a parcel";
  const legacy = JSON.stringify({ version: 1, data });

  await page.goto("/");
  await page.evaluate(
    ({ demoKey, localKey, legacy }) => {
      localStorage.setItem(demoKey, legacy);
      localStorage.setItem(localKey, legacy);
    },
    { demoKey, localKey, legacy },
  );
  await page.goto("/?demo=1");
  await expect(page.getByRole("heading", { name: "Study", exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Walk the dog", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Completed (1)" }).click();
  await expect(
    page.getByRole("button", { name: "Reopen Reply to emails" }),
  ).toBeVisible();
  const saved = await page.evaluate(
    ({ demoKey, localKey }) => ({
      demo: JSON.parse(localStorage.getItem(demoKey)!),
      local: localStorage.getItem(localKey),
    }),
    { demoKey, localKey },
  );
  expect(saved.local).toBe(legacy);
  expect(saved.demo.data).toEqual({
    ...data,
    habits: data.habits.map((habit) =>
      habit.id === study.id
        ? { ...habit, name: "Study", history: [{ ...habit.history[0], name: "Study" }] }
        : habit,
    ),
    tasks: data.tasks.map((task, index) => ({
      ...task,
      title: ["Buy groceries", "Reply to emails", "Pick up a parcel"][index],
    })),
  });
  expect(saved.demo.demoExamplesVersion).toBe(1);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Edit task Buy groceries" }),
  ).toBeVisible();
});

test("habit actions explain themselves and permanent deletion removes check-ins", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add 3 example habits" }).click();
  for (const habit of ["Study something new", "Read a book"]) {
    await page.getByRole("button", { name: `Log ${habit}`, exact: true }).click();
    await page.getByRole("button", { name: "Use target amount" }).click();
    await page.getByRole("button", { name: "Save progress" }).click();
  }
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  const edit = page.getByRole("button", { name: "Edit Read a book", exact: true });
  await edit.hover();
  await expect(edit.getByText("Edit habit", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(edit.getByText("Edit habit", { exact: true })).toBeHidden();
  await edit.press("Tab");
  const archive = page.getByRole("button", { name: "Archive Read a book", exact: true });
  await expect(archive).toBeFocused();
  await expect(archive.getByText("Archive habit", { exact: true })).toBeVisible();

  const confirmation = page.getByRole("dialog", { name: "Delete this habit?" });
  const deleteActive = page.getByRole("button", {
    name: "Delete Study something new",
    exact: true,
  });
  await deleteActive.click();
  await expect(confirmation).toContainText("Study something new");
  await expect(confirmation).toContainText("XP will be recalculated");
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(deleteActive).toBeVisible();

  const otherTab = await page.context().newPage();
  await otherTab.goto("/");
  await otherTab
    .getByRole("button", { name: "Edit progress for Study something new" })
    .click();
  for (const habit of ["Study something new", "Read a book"]) {
    if (habit === "Read a book") {
      await archive.click();
      await page.getByRole("button", { name: /Archived/ }).click();
    }
    await page.getByRole("button", { name: `Delete ${habit}`, exact: true }).click();
    await confirmation.getByRole("button", { name: "Delete habit" }).click();
    await expect(confirmation).toHaveCount(0);
    await expect(page.getByRole("heading", { name: habit, exact: true })).toHaveCount(0);
  }
  await otherTab.getByRole("button", { name: "Save progress" }).click();
  await expect(otherTab.getByRole("dialog").getByRole("alert")).toBeVisible();
  await otherTab.close();
  await page.reload();
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Insights", exact: true }).click();
  const history = page.getByRole("table", { name: "Habit history by date" });
  await expect(history.getByRole("rowheader", { name: "Morning run" })).toBeVisible();
  await expect(history.getByRole("rowheader", { name: "Read a book" })).toHaveCount(0);
});

test("archive preserves XP, theme survives reload, and screens fit phone/tablet/desktop", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Add 3 example habits" }).click();
  await page.getByRole("button", { name: "Log Read a book", exact: true }).click();
  await page.getByRole("button", { name: "Use target amount" }).click();
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Archive Read a book", exact: true }).click();
  await page.getByRole("button", { name: /Archived/ }).click();
  await expect(
    page.getByRole("button", { name: "Restore Read a book", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Insights", exact: true }).click();
  await page.getByRole("button", { name: "View chart data", exact: true }).click();
  await expect(
    page
      .getByRole("table", { name: "Completed habits by date" })
      .locator("tbody tr")
      .last()
      .locator("td")
      .last(),
  ).toHaveText("1");
  await switchTheme(page, "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/?demo=1");
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const name of ["Today", "Habits", "Insights", "My Dino"]) {
      await page
        .getByRole("button", {
          name: name === "My Dino" ? /^My Dino/ : name,
          exact: true,
        })
        .click();
      const visibleDate = page.locator("time.today-date:visible");
      if (name === "Today" || width > 760) await expect(visibleDate).toBeVisible();
      else await expect(visibleDate).toHaveCount(0);
      if (name === "Insights")
        await expect(
          page.getByRole("heading", { name: "Small steps, over time." }),
        ).toBeVisible();
      await expect(page.locator("main")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${name} at ${width}px fits`,
      ).toBe(true);
    }
  }
  await page.getByRole("button", { name: "Today", exact: true }).click();
  const habitHelp = page.getByRole("button", { name: "How habit tracking works" });
  await habitHelp.focus();
  await page.keyboard.press("Enter");
  const help = page.getByRole("dialog", { name: "How habit tracking works" });
  await expect(help.getByText(/making your bed/)).toBeVisible();
  await expect(help.getByText("2 km", { exact: true })).toBeVisible();
  await expect(help.getByText("20 XP", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Choose a habit date")).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect(habitHelp).toBeFocused();
  await switchTheme(page, "light");
  expect(errors).toEqual([]);
});

test("habits can start earlier and keep previous check-ins when edited", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-25T04:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name").fill("Evening stretch");
  const start = page.getByLabel("Start date");
  await expect(start).toHaveValue("2026-11-25");
  await start.fill("2026-11-26");
  const create = page.getByRole("button", { name: "Create habit", exact: true });
  await create.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Choose a valid start date on or before today.",
  );
  await start.fill("2026-11-24");
  await create.click();
  await expect(page.getByText("0 of 6 habit targets")).toBeVisible();

  const viewedDate = page.getByLabel("Choose a habit date");
  const addCheckIn = page.getByRole("button", {
    name: "Log Evening stretch",
    exact: true,
  });
  await viewedDate.fill("2026-11-23");
  await expect(addCheckIn).toHaveCount(0);
  await viewedDate.fill("2026-11-24");
  await addCheckIn.click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Edit Evening stretch", exact: true }).click();
  await expect(start).toHaveValue("2026-11-24");
  await start.fill("2026-11-25");
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  await save.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Start date can’t be after your first check-in.",
  );
  await start.fill("2026-11-22");
  await save.click();
  await expect(page.getByRole("dialog", { name: "Edit habit" })).toHaveCount(0);

  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByText("1 of 7 habit targets")).toBeVisible();
  await viewedDate.fill("2026-11-22");
  await addCheckIn.click();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Insights", exact: true }).click();
  const history = page.getByRole("table", { name: "Habit history by date" });
  await expect(history.getByRole("cell", { name: "Completed", exact: true })).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Previous history week" }).click();
  await expect(history.getByRole("cell", { name: "Completed", exact: true })).toHaveCount(
    1,
  );
  await expect(history.getByRole("rowheader", { name: "Evening stretch" })).toBeVisible();
});

test("Start date opens from the whole field in both habit forms", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-25T04:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name").fill("Screen break");

  const start = page.getByLabel("Start date", { exact: true });
  const openPicker = page.locator(".habit-start-date:open");
  const width = (await start.boundingBox())!.width;
  await start.focus();
  await expect(start).toBeFocused();
  for (const x of [20, width / 2, width - 20]) {
    await start.click({ position: { x, y: 20 } });
    await expect(openPicker).toHaveCount(1);
    await expect(start).not.toBeFocused();
    await page.keyboard.press("Escape");
    await expect(openPicker).toHaveCount(0);
  }
  await start.click();
  await expect(openPicker).toHaveCount(1);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(start).toHaveValue("2026-11-24");
  await page.getByRole("button", { name: "Create habit", exact: true }).click();

  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Edit Screen break", exact: true }).click();
  await expect(start).toHaveValue("2026-11-24");
  await start.click();
  await expect(openPicker).toHaveCount(1);
  await expect(start).not.toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(start).toHaveValue("2026-11-23");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Edit Screen break", exact: true }).click();
  await expect(start).toHaveValue("2026-11-23");
});

test("Today headings and cross-year history dates fit phone, tablet, and desktop", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-30T04:00:00Z"));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?demo=1");
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.getByRole("button", { name: "Today", exact: true }).click();
    const todayHeader = page.locator(".page-heading .mobile-header-date");
    if (width <= 760) {
      await expect(todayHeader).toHaveText("Wednesday, 30 December 2026");
      await expect(page.locator(".page-heading > div > :visible").first()).toHaveClass(
        "mobile-header-date",
      );
      await expect(todayHeader.locator("time")).toHaveCSS("color", "rgb(68, 101, 25)");
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" }).locator("time"),
      ).toHaveCount(0);
      await page.getByLabel("Choose a habit date").fill("2026-12-29");
      await expect(todayHeader).toHaveText("Today · Wednesday, 30 December 2026");
      await page.getByRole("button", { name: "Back to today" }).click();
    } else {
      await expect(todayHeader).toBeHidden();
      await expect(page.locator(".sidebar time")).toBeVisible();
    }
    const weekTitle = page.getByRole("heading", { name: "This Week", exact: true });
    const habitTitle = page.getByRole("heading", { name: /Your habits/ });
    const taskTitle = page.getByRole("heading", { name: /Daily to-do/ });
    const titleStyle = await weekTitle.evaluate((heading) => {
      const { fontSize, fontWeight } = getComputedStyle(heading);
      return { fontSize, fontWeight };
    });
    for (const heading of [habitTitle, taskTitle]) {
      await expect(heading).toHaveCSS("font-size", titleStyle.fontSize);
      await expect(heading).toHaveCSS("font-weight", titleStyle.fontWeight);
    }
    if (width <= 580) {
      const weekInfo = page.getByRole("button", {
        name: "How weekly goals are calculated",
      });
      const habitInfo = page.getByRole("button", { name: "How habit tracking works" });
      const weekTitleBox = (await weekTitle.boundingBox())!;
      const habitTitleBox = (await habitTitle.boundingBox())!;
      const weekInfoBox = (await weekInfo.boundingBox())!;
      const habitInfoBox = (await habitInfo.boundingBox())!;
      const weekGap = weekInfoBox.x - weekTitleBox.x - weekTitleBox.width;
      const habitGap = habitInfoBox.x - habitTitleBox.x - habitTitleBox.width;
      expect(weekGap).toBeLessThanOrEqual(8);
      expect(habitGap).toBeCloseTo(weekGap);
      expect(habitInfoBox.width).toBe(weekInfoBox.width);
      await expect(habitInfo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await weekInfo.click();
      await expect(
        page.getByRole("dialog", { name: "How weekly goals are calculated" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await habitInfo.click();
      await expect(
        page.getByRole("dialog", { name: "How habit tracking works" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      const calendar = page.getByLabel("Choose a habit date");
      const calendarBox = (await calendar.boundingBox())!;
      expect(calendarBox.x).toBeGreaterThan(habitInfoBox.x + habitInfoBox.width);
      await calendar.click();
      await expect(page.locator(".date-picker-button input:open")).toHaveCount(1);
      await page.keyboard.press("Escape");
    }
    await page.getByRole("button", { name: "Insights", exact: true }).click();
    const weekLabel = page.locator(".history-week-label");
    await expect(weekLabel).toHaveText("28 Dec 2026 – 3 Jan 2027");
    const layout = await weekLabel.evaluate((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      const text = range.getBoundingClientRect();
      const card = label.closest(".habit-history")!.getBoundingClientRect();
      const controls = label.parentElement!.getBoundingClientRect();
      return {
        fits: controls.left >= card.left && controls.right <= card.right,
        oneLine: text.height < Number.parseFloat(getComputedStyle(label).fontSize) * 1.8,
        pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    expect(layout).toEqual({ fits: true, oneLine: true, pageFits: true });
    await page.getByRole("button", { name: "Previous history week" }).click();
    await expect(weekLabel).toHaveText("21 Dec – 27 Dec 2026");
    await page.getByRole("button", { name: "Next history week" }).click();
    await expect(weekLabel).toHaveText("28 Dec 2026 – 3 Jan 2027");
    if (width <= 760) {
      const scroll = page.getByRole("region", { name: "Scrollable habit history" });
      await scroll.evaluate((element) => {
        element.scrollLeft = 100;
      });
      expect(await scroll.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
});

test("weekly goals explain their total and history distinguishes gaps from flexible days", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-25T04:00:00Z"));
  const data = createStarterData("2026-11-18");
  const [study, run, read] = data.habits;
  study.created_on = "2026-11-25";
  read.created_on = "2026-11-25";
  data.logs = [study, run, read].map((habit) => ({
    id: habit.id,
    habit_id: habit.id,
    date: "2026-11-25",
    value: habit.target,
    target: habit.target,
    metric: habit.metric,
    unit: habit.unit,
    user_id: null,
  }));
  const earlier = {
    ...study,
    id: "earlier",
    name: "Archived study",
    created_on: "2026-11-18",
    archived_on: "2026-11-23",
    history: [{ ...study.history[0], name: "Archived study" }],
  };
  data.habits.push(earlier);
  data.logs.push({
    ...data.logs[0],
    id: "partial-earlier",
    habit_id: earlier.id,
    date: "2026-11-18",
    value: 15,
  });
  await page.addInitScript((workspace) => {
    localStorage.setItem(
      "dinohabits:local:v1",
      JSON.stringify({ version: 1, data: workspace }),
    );
  }, data);
  await page.goto("/");
  await expect(page.locator("time.today-date:visible")).toHaveText(
    "Wednesday, 25 November 2026",
  );
  await expect(page.getByText("3 of 13 habit targets")).toBeVisible();
  await expect(page.getByText("1/3 sessions this week", { exact: true })).toBeVisible();
  const weekInfo = page.getByRole("button", { name: "How weekly goals are calculated" });
  await weekInfo.focus();
  await page.keyboard.press("Enter");
  const details = page.getByRole("dialog", { name: "How weekly goals are calculated" });
  await expect(
    details.getByText("Monday 23 November – Sunday, 29 November 2026"),
  ).toBeVisible();
  await expect(details.getByRole("cell", { name: "1/5", exact: true })).toHaveCount(2);
  await expect(details.getByRole("cell", { name: "1/3", exact: true })).toBeVisible();
  await expect(
    details.getByRole("cell", { name: "3/13 (23%)", exact: true }),
  ).toBeVisible();
  await expect(details.getByText(/5 \+ 5 \+ 3 = 13/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(weekInfo).toBeFocused();
  await page.getByRole("button", { name: "View insights" }).click();
  const table = page.getByRole("table", { name: "Habit history by date" });
  await expect(
    table.getByRole("columnheader", { name: "Wednesday, 25 November 2026" }),
  ).toBeVisible();
  const studyRow = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: study.name, exact: true }) });
  await expect(studyRow.locator("td:empty")).toHaveCount(6);
  await expect(page.getByText("Pending", { exact: true })).toHaveCount(0);
  await expect(
    studyRow.getByRole("cell", { name: "Completed (30/30 minutes)" }),
  ).toBeVisible();
  const runRow = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: run.name, exact: true }) });
  await expect(runRow.locator("td:empty")).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  const columns = table.locator("thead th");
  const currentWidths = await columns.evaluateAll((cells) =>
    cells.map((cell) => cell.getBoundingClientRect().width),
  );
  await page.getByRole("button", { name: "Previous history week" }).click();
  await expect(
    table.getByRole("columnheader", { name: "Wednesday, 18 November 2026" }),
  ).toBeVisible();
  const earlierRow = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: earlier.name }) });
  await expect(
    earlierRow.getByRole("cell", { name: "Not completed (15/30 minutes)" }),
  ).toBeVisible();
  await expect(
    earlierRow.getByRole("cell", { name: "Not completed", exact: true }),
  ).toHaveCount(4);
  expect(
    await columns.evaluateAll((cells) =>
      cells.map((cell) => cell.getBoundingClientRect().width),
    ),
  ).toEqual(currentWidths);
  await page.getByRole("button", { name: "Next history week" }).click();
  await expect(
    table.getByRole("columnheader", { name: "Wednesday, 25 November 2026" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  const scroller = page.getByRole("region", { name: "Scrollable habit history" });
  const { scrolled, frozen } = await scroller.evaluate((element) => {
    const firstColumn = element.querySelector("tbody th")!;
    const startX = firstColumn.getBoundingClientRect().left;
    element.scrollLeft = element.scrollWidth;
    return {
      scrolled: element.scrollLeft > 0,
      frozen: Math.abs(firstColumn.getBoundingClientRect().left - startX) < 1,
    };
  });
  expect(scrolled && frozen).toBe(true);
  const trend = page.getByRole("img", { name: /14-day trend for Study something new/ });
  await expect(trend.getByText("12 Nov", { exact: true })).toBeVisible();
  const firstDate = (await trend.getByText("12 Nov", { exact: true }).boundingBox())!;
  const zero = (await trend.getByText("0", { exact: true }).boundingBox())!;
  expect(firstDate.x - (zero.x + zero.width)).toBeGreaterThanOrEqual(8);
  expect(firstDate.y - (zero.y + zero.height)).toBeGreaterThanOrEqual(4);
});

test("future tasks remain reachable and editable", async ({ page }) => {
  await page.goto("/");
  const dateInput = page.getByLabel("New task date");
  const openDateInput = page.locator(".task-add-date input:open");
  await page.locator(".task-add-date").click({ position: { x: 10, y: 10 } });
  await expect(openDateInput).toHaveCount(1);
  await expect(dateInput).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect(openDateInput).toHaveCount(0);
  await dateInput.focus();
  await expect(dateInput).toBeFocused();
  await dateInput.click({ position: { x: 7, y: 8 } });
  await expect(openDateInput).toHaveCount(1);
  await expect(dateInput).not.toBeFocused();
  await page.keyboard.press("Escape");
  await page.getByLabel("New task", { exact: true }).fill("Film tomorrow");
  await dateInput.fill(shiftDate(today(), 1));
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.getByText("Upcoming (1)", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Film tomorrow", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Complete Film tomorrow", exact: true }).click();
  await page.getByRole("button", { name: "Completed (1)", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Reopen Film tomorrow",
      exact: true,
    }),
  ).toBeVisible();
});

test("key views and dialogs meet automated accessibility checks", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/?demo=1");
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await switchTheme(page, "dark");
    await page.getByRole("button", { name: "Open settings" }).click();
    const settings = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(settings.violations, `${theme} Settings`).toEqual([]);
    await page.keyboard.press("Escape");
    for (const name of ["Today", "Habits", "Insights", "My Dino"]) {
      await page
        .getByRole("button", {
          name: name === "My Dino" ? /^My Dino/ : name,
          exact: true,
        })
        .click();
      if (name === "Insights")
        await expect(
          page.getByRole("heading", { name: "Small steps, over time." }),
        ).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(results.violations, `${theme} ${name}`).toEqual([]);
    }
  }
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  const dialog = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(dialog.violations).toEqual([]);
});

test("storage failures keep the task draft and never report a successful save", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your first small step." }),
  ).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    };
  });
  await page.getByLabel("New task", { exact: true }).fill("Unsaved draft");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Browser storage is full");
  await expect(page.getByLabel("New task", { exact: true })).toHaveValue("Unsaved draft");
  await page.reload();
  await expect(page.getByRole("button", { name: "Edit task Unsaved draft" })).toHaveCount(
    0,
  );
});
