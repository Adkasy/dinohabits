import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { today, shiftDate } from "../../src/domain";

test("habit progress persists, XP is idempotent, and task completion awards no XP", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your first small step." }),
  ).toBeVisible();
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
  await page.getByLabel("Cara mencatat").selectOption("count");
  await page.getByRole("button", { name: "Create habit", exact: true }).click();
  await page.getByRole("button", { name: "Catat Read", exact: true }).click();
  await page.getByLabel("Jumlah tercatat").fill("5");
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
  await expect(page.locator("tbody tr").last().locator("td").last()).toHaveText("1");
  await page.getByRole("button", { name: "Ganti ke tema gelap" }).click();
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
  expect(errors).toEqual([]);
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
