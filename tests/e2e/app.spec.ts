import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createStarterData, today, shiftDate } from "../../src/domain";

test("habit progress persists, XP is idempotent, and task completion awards no XP", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your first small step." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cara hitung target mingguan" }).click();
  const emptyWeek = page.getByRole("dialog", { name: "Cara hitung target mingguan" });
  await expect(emptyWeek.getByText("Belum ada target minggu ini.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Nama habit").fill("Stretch");
  await page.getByRole("button", { name: "Create habit", exact: true }).click();
  await page.getByRole("button", { name: "Catat Stretch", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Ubah catatan Stretch" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ubah catatan Stretch" }).click();
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Catat Stretch", exact: true }).click();
  await page.getByLabel("Task baru", { exact: true }).fill("Take content");
  await page.getByRole("button", { name: "Tambah task", exact: true }).click();
  await page
    .getByRole("button", { name: "Selesaikan Take content", exact: true })
    .click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Nama habit").fill("Read");
  await page.getByRole("button", { name: "Ikon Menulis" }).click();
  await page.getByRole("button", { name: "Warna teal" }).click();
  await page.getByLabel("Cara mencatat").selectOption("count");
  await expect(page.getByLabel("Cara mencatat")).toHaveAccessibleDescription(
    "Contoh: baca 10 halaman, lari 3 km, atau minum 8 gelas.",
  );
  await page.getByRole("button", { name: "Create habit", exact: true }).click();
  await page.getByRole("button", { name: "Catat Read", exact: true }).click();
  const progress = page.getByLabel("Jumlah tercatat");
  await expect(progress).toHaveValue("");
  await progress.pressSequentially("5");
  await expect(progress).toHaveValue("5");
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Catat Read", exact: true }).click();
  await page.getByRole("button", { name: "Isi sesuai target" }).click();
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ubah catatan Read", exact: true }).click();
  await page.getByLabel("Jumlah tercatat").fill("20");
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await expect(page.getByText("40 / 100 XP", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Edit Read", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ikon Menulis" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Warna teal" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("overdue tasks can be deleted and restored; future tasks keep their date", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Task baru", { exact: true }).fill("Shot tambahan");
  await page.getByLabel("Tanggal task baru").fill(shiftDate(today(), -1));
  await page.getByRole("button", { name: "Tambah task", exact: true }).click();
  await expect(page.getByText("Tertunda", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Hapus Shot tambahan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Shot tambahan", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Urungkan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Shot tambahan", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit task Shot tambahan", exact: true })
    .click();
  await page.getByLabel("Task", { exact: true }).fill("Shot sudah dijadwalkan");
  await page.getByLabel("Tanggal", { exact: true }).fill(today());
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Shot sudah dijadwalkan" }),
  ).toBeVisible();
  await expect(page.getByText("Tertunda", { exact: false })).toHaveCount(0);
});

test("backup export/import restores data and demo stays isolated", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mulai dari 3 contoh habit" }).click();
  await expect(
    page.getByRole("heading", { name: "Belajar hal baru", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Buka settings", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup", exact: true }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  await page.getByRole("button", { name: "Import backup", exact: true }).click();
  await page.getByLabel("File backup", { exact: true }).setInputFiles(filePath!);
  await expect(page.getByRole("dialog", { name: "Import this backup?" })).toBeVisible();
  await page.getByRole("button", { name: "Ganti & import", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Belajar hal baru", exact: true }),
  ).toBeVisible();
  await page.goto("/?demo=1");
  await expect(page.getByText(/Demo mode/)).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Belajar hal baru", exact: true }),
  ).toBeVisible();
});

test("archive preserves XP, theme survives reload, and screens fit phone/tablet/desktop", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Mulai dari 3 contoh habit" }).click();
  await page.getByRole("button", { name: "Catat Baca buku", exact: true }).click();
  await page.getByRole("button", { name: "Isi sesuai target" }).click();
  await page.getByRole("button", { name: "Save progress", exact: true }).click();
  await page.getByRole("button", { name: "Habits", exact: true }).click();
  await page.getByRole("button", { name: "Arsipkan Baca buku", exact: true }).click();
  await page.getByRole("button", { name: /Archived/ }).click();
  await expect(
    page.getByRole("button", { name: "Aktifkan Baca buku", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.getByText("20 / 100 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Insights", exact: true }).click();
  await page.getByRole("button", { name: "Lihat data chart", exact: true }).click();
  await expect(
    page
      .getByRole("table", { name: "Habit tercapai per hari" })
      .locator("tbody tr")
      .last()
      .locator("td")
      .last(),
  ).toHaveText("1");
  await page.getByRole("button", { name: "Ganti ke tema gelap" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/?demo=1");
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(page.locator("time.today-date:visible")).toBeVisible();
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
      await expect(page.locator("main")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${name} at ${width}px fits`,
      ).toBe(true);
    }
  }
  await page.getByRole("button", { name: "Buka settings" }).click();
  await expect(
    page.getByRole("dialog", { name: "Your space, your settings" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ganti ke tema terang" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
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
    name: "Belajar lama",
    created_on: "2026-11-18",
    archived_on: "2026-11-23",
    history: [{ ...study.history[0], name: "Belajar lama" }],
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
    "Rabu, 25 November 2026",
  );
  await expect(page.getByText("3 dari 13 target habit")).toBeVisible();
  const weekInfo = page.getByRole("button", { name: "Cara hitung target mingguan" });
  await weekInfo.focus();
  await page.keyboard.press("Enter");
  const details = page.getByRole("dialog", { name: "Cara hitung target mingguan" });
  await expect(
    details.getByText("Senin, 23 November – Minggu, 29 November 2026"),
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
  const table = page.getByRole("table", { name: "Riwayat habit per tanggal" });
  await expect(
    table.getByRole("columnheader", { name: "Rabu, 25 November 2026" }),
  ).toBeVisible();
  const studyRow = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: study.name, exact: true }) });
  await expect(studyRow.locator("td:empty")).toHaveCount(2);
  await expect(studyRow.getByRole("cell", { name: "Menunggu", exact: true })).toHaveCount(
    4,
  );
  await expect(
    studyRow.getByRole("cell", { name: "Tercapai (30/30 menit)" }),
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
  await page.getByRole("button", { name: "Minggu riwayat sebelumnya" }).click();
  await expect(
    table.getByRole("columnheader", { name: "Rabu, 18 November 2026" }),
  ).toBeVisible();
  const earlierRow = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: earlier.name }) });
  await expect(
    earlierRow.getByRole("cell", { name: "Tidak dilakukan (15/30 menit)" }),
  ).toBeVisible();
  await expect(
    earlierRow.getByRole("cell", { name: "Tidak dilakukan", exact: true }),
  ).toHaveCount(4);
  expect(
    await columns.evaluateAll((cells) =>
      cells.map((cell) => cell.getBoundingClientRect().width),
    ),
  ).toEqual(currentWidths);
  await page.getByRole("button", { name: "Minggu riwayat berikutnya" }).click();
  await expect(
    table.getByRole("columnheader", { name: "Rabu, 25 November 2026" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  const scroller = page.getByRole("region", { name: "Gulir tabel riwayat" });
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
  const trend = page.getByRole("img", { name: /Tren Belajar hal baru/ });
  await expect(trend.getByText("12 Nov", { exact: true })).toBeVisible();
  const firstDate = (await trend.getByText("12 Nov", { exact: true }).boundingBox())!;
  const zero = (await trend.getByText("0", { exact: true }).boundingBox())!;
  expect(firstDate.x - (zero.x + zero.width)).toBeGreaterThanOrEqual(8);
  expect(firstDate.y - (zero.y + zero.height)).toBeGreaterThanOrEqual(4);
});

test("future tasks remain reachable and editable", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Task baru", { exact: true }).fill("Shoot besok");
  await page.getByLabel("Tanggal task baru").fill(shiftDate(today(), 1));
  await page.getByRole("button", { name: "Tambah task", exact: true }).click();
  await page.getByText("Upcoming (1)", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit task Shoot besok", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Selesaikan Shoot besok", exact: true }).click();
  await page.getByRole("button", { name: "Completed (1)", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Batalkan selesai Shoot besok",
      exact: true,
    }),
  ).toBeVisible();
});

test("key views and dialogs meet automated accessibility checks", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/?demo=1");
  for (const theme of ["light", "dark"]) {
    if (theme === "dark")
      await page.getByRole("button", { name: "Ganti ke tema gelap" }).click();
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
  await page.getByLabel("Task baru", { exact: true }).fill("Draft yang belum tersimpan");
  await page.getByRole("button", { name: "Tambah task", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Penyimpanan browser penuh");
  await expect(page.getByLabel("Task baru", { exact: true })).toHaveValue(
    "Draft yang belum tersimpan",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Edit task Draft yang belum tersimpan" }),
  ).toHaveCount(0);
});
