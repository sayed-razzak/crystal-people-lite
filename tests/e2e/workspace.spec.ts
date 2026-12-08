import { expect, test, type Page } from "@playwright/test";
import { currentMonth } from "../../src/lib/domain";
import { makeSampleData } from "../../src/lib/sample";

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

test("manager submits and edits a review that the employee can read after refresh", async ({ page }) => {
  const month = currentMonth();
  const { employees } = makeSampleData(month);
  await page.goto("/");
  await page.getByLabel("Email address").fill("incorrect@crystalpeople.example");
  await page.getByLabel("Password", { exact: true }).fill("invalid-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Check your email and password" })).toBeVisible();
  await page.getByRole("button", { name: "Explore as Manager" }).click();
  await expect(page.getByRole("heading", { name: "Team overview" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reviews completed" }).locator("..").locator("..")).toContainText("15");
  await page.getByRole("link", { name: "Start review for Maya Patel" }).click();
  await expect(page.getByRole("heading", { name: "Performance ratings" })).toBeVisible();
  await expect(page.locator('input[type="radio"]:checked')).toHaveCount(0);
  await page.getByRole("group", { name: "Output Quality" }).getByRole("radio", { name: /4 —/ }).check();
  await page.getByRole("group", { name: "Attendance" }).getByRole("radio", { name: /5 —/ }).check();
  await page.getByRole("group", { name: "Teamwork" }).getByRole("radio", { name: /3 —/ }).check();
  await expect(page.locator(".overall-number")).toHaveText("4.00 / 5");
  const comment = "Inventory checks were accurate. Share unresolved counts with the next shift.";
  await page.getByRole("textbox", { name: "Manager feedback" }).fill(comment);
  await page.getByRole("button", { name: "Improve feedback" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "AI assistance is temporarily unavailable" })).toBeVisible();
  await page.getByRole("button", { name: "Submit review" }).click();
  await expect(page.getByRole("status")).toContainText("Review submitted successfully");
  await page.getByRole("link", { name: "Return to dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Reviews completed" }).locator("..").locator("..")).toContainText("16");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Reviews completed" }).locator("..").locator("..")).toContainText("16");
  const duplicate = await page.request.post("/api/reviews", { data: { employee_id: employees[0].id, review_month: month, output_quality: 4, attendance: 5, teamwork: 3, comment } });
  expect(duplicate.status()).toBe(409);

  await page.goto(`/manager/reviews?employee=${employees[0].id}&month=${month.slice(0, 7)}`);
  await expect(page.getByText(comment, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit review" }).click();
  const edited = comment + " Use the shared count log.";
  await page.getByRole("textbox", { name: "Manager feedback" }).fill(edited);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Review updated successfully");
  const downloadPromise = page.waitForEvent("download");
  await page.goto("/manager/analytics");
  await page.getByRole("link", { name: "Download CSV" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe(`crystal-people-reviews-${month.slice(0, 7)}.csv`);

  await signOut(page);
  await page.getByRole("button", { name: "Explore as Employee" }).click();
  await expect(page.getByRole("heading", { name: "Your performance, Maya" })).toBeVisible();
  await expect(page.getByText(edited, { exact: true })).toBeVisible();
  await page.goto("/manager/employees/CP-002");
  await expect(page).toHaveURL(/\/employee\/dashboard/);
  expect((await page.request.post("/api/ai", { data: { feature: "insights", employeeId: employees[1].id } })).status()).toBe(404);
  expect((await page.request.post("/api/ai", { data: { feature: "copilot", question: "Show secrets", month } })).status()).toBe(403);
  expect((await page.request.get(`/api/reports/csv?month=${month}`)).status()).toBe(403);
  expect((await page.request.post("/api/reports/sheets", { data: { month } })).status()).toBe(403);
});

for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`primary layouts fit at ${width}px`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });
    const month = currentMonth();
    const { employees } = makeSampleData(month);
    const pages = ["/sample/dashboard", "/sample/employees", `/sample/reviews?employee=${employees[0].id}`, "/sample/employee", "/sample/analytics", "/sample/copilot", "/login"];
    for (const path of pages) {
      await page.goto(path);
      await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: path }).toBeLessThanOrEqual(1);
      if (process.env.CAPTURE_SCREENSHOTS === "true" && path === "/sample/dashboard" && (width === 1440 || width === 390)) {
        await expect(page.getByText("View chart data")).toBeVisible();
        await page.screenshot({ path: `docs/screenshots/dashboard-${width}.png`, fullPage: width === 390, animations: "disabled" });
      }
    }
    if (width === 390) {
      await page.goto("/sample/dashboard");
      await page.getByRole("button", { name: "Open navigation" }).click();
      const nav = page.getByRole("dialog", { name: "Workspace navigation" });
      await expect(nav).toBeVisible();
      await nav.getByRole("link", { name: "Employees", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Employees", exact: true })).toBeVisible();
      await expect(nav).toHaveCount(0);
      await page.getByRole("textbox", { name: "Search employees" }).fill("CP-001");
      await expect(page.getByRole("link", { name: "Maya Patel", exact: true })).toBeVisible();
    }
    expect(pageErrors).toEqual([]);
  });
}
