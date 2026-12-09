import { expect, test, type Page } from "@playwright/test";
import { currentMonth, monthLabel, shiftMonth } from "../../src/lib/domain";
import { makeSampleData } from "../../src/lib/sample";

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

test("overview cards show the employee lists behind their counts", async ({ page }) => {
  const month = currentMonth().slice(0, 7);
  for (const [label, status, count] of [
    ["Total employees", "active", 20],
    ["Reviews completed", "completed", 15],
    ["Pending reviews", "pending", 5],
  ] as const) {
    await page.goto(`/sample/dashboard?month=${month}`);
    const card = page.getByRole("link", { name: new RegExp(`^${label}`) });
    await expect(card.locator(".metric-value")).toHaveText(String(count));
    await card.click();
    await expect(page).toHaveURL(`/sample/employees?month=${month}&status=${status}`);
    await expect(page.getByLabel("Review status")).toHaveValue(status);
    await expect(page.getByText(`${count} of 20 employees`)).toBeVisible();
    if (status === "completed") await expect(page.getByRole("link", { name: "View review", exact: true })).toHaveCount(count);
    if (status === "pending") await expect(page.getByRole("link", { name: "Start review", exact: true })).toHaveCount(count);
  }
});

test("manager can ask Copilot from the dashboard at a mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.goto("/login");
  await expect(page.locator(".login-mobile-brand img")).toHaveAttribute("src", /\/crystal-logo\.webp$/);
  await page.getByRole("button", { name: "Explore as Manager" }).click();
  const month = shiftMonth(currentMonth(), -1);
  await page.getByLabel("Review month").selectOption(month);
  const overview = `/manager/dashboard?month=${month.slice(0, 7)}`;
  await expect(page).toHaveURL(overview);
  const launcher = page.getByRole("button", { name: "Ask Copilot" });
  await launcher.click();
  const dialog = page.getByRole("dialog", { name: "Crystal AI Copilot" });
  await expect(dialog.getByText(monthLabel(month))).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Send" })).toBeInViewport();
  await page.route("**/api/ai", (route) => route.fulfill({ json: {
    success: true, data: { answer: "20 of 20 reviews are complete.", source: "/manager/analytics" },
  } }), { times: 1 });
  const request = page.waitForRequest((r) => r.url().endsWith("/api/ai"));
  const question = "How many reviews are complete?";
  await dialog.getByRole("textbox", { name: "Ask Copilot" }).fill(question);
  await dialog.getByRole("button", { name: "Send" }).click();
  expect((await request).postDataJSON()).toEqual({ feature: "copilot", question, month });
  await expect(dialog.getByText("20 of 20 reviews are complete.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(launcher).toBeFocused();
  await expect(page).toHaveURL(overview);
  await launcher.click();
  await expect(dialog.getByText("20 of 20 reviews are complete.")).toBeVisible();
});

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
  await expect(page.getByRole("heading", { name: /Good .*Rajesh/ })).toBeVisible();
  await expect(page.locator(".activity-card").getByRole("list")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reviews completed" }).locator("..").locator("..")).toContainText("15");
  await page.getByRole("link", { name: "Start review for Aarav Sharma" }).click();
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
  const staleSuggestion = "This suggestion was generated for the earlier draft.";
  let finishCoach!: () => void;
  const pendingCoach = new Promise<void>((resolve) => { finishCoach = resolve; });
  await page.route("**/api/ai", async (route) => {
    await pendingCoach;
    await route.fulfill({ json: { success: true, data: { improvedFeedback: staleSuggestion, suggestions: [] } } });
  }, { times: 1 });
  const started = page.waitForRequest((request) => request.url().endsWith("/api/ai"));
  await page.getByRole("button", { name: "Improve feedback" }).click();
  await started;
  const feedback = page.getByRole("textbox", { name: "Manager feedback" });
  await feedback.fill(comment + " Handover complete.");
  finishCoach();
  await expect(page.getByRole("button", { name: "Improve feedback" })).toBeEnabled();
  await expect(page.getByText(staleSuggestion)).toHaveCount(0);
  await feedback.fill(comment);
  await page.getByRole("button", { name: "Submit review" }).click();
  await expect(page.getByRole("status")).toContainText("Review submitted successfully");
  await expect(page.getByRole("region", { name: "Review submitted successfully" })).toBeFocused();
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
  await page.getByRole("button", { name: "View saved review" }).click();
  await expect(page.getByRole("button", { name: "Edit review" })).toBeVisible();
  await expect(page.getByText(edited, { exact: true })).toBeVisible();
  await page.goto("/manager/analytics");
  const exportActions = page.getByRole("group", { name: "Report exports" });
  const sheetsButton = exportActions.getByRole("button", { name: "Google Sheets" });
  await sheetsButton.click();
  const sheets = page.getByRole("dialog", { name: "Google Sheets" });
  await expect(sheets.getByText("Setup required")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheets).toHaveCount(0);
  await expect(sheetsButton).toBeFocused();
  const downloadPromise = page.waitForEvent("download");
  await exportActions.getByRole("link", { name: "Download CSV" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe(`crystal-people-reviews-${month.slice(0, 7)}.csv`);

  await signOut(page);
  await page.getByRole("button", { name: "Explore as Employee" }).click();
  await expect(page.getByRole("heading", { name: "My performance" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Good .*Aarav/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask Copilot" })).toHaveCount(0);
  await expect(page.getByText(edited, { exact: true })).toBeVisible();
  await page.goto("/manager/employees/CP-002");
  await expect(page).toHaveURL(/\/employee\/dashboard/);
  expect((await page.request.post("/api/ai", { data: { feature: "insights", employeeId: employees[1].id } })).status()).toBe(404);
  expect((await page.request.post("/api/ai", { data: { feature: "copilot", question: "Show secrets", month } })).status()).toBe(403);
  expect((await page.request.get(`/api/reports/csv?month=${month}`)).status()).toBe(403);
  expect((await page.request.post("/api/reports/sheets", { data: { month } })).status()).toBe(403);
});

test("a past reporting period follows the manager from directory to employee history", async ({ page }) => {
  const past = shiftMonth(currentMonth(), -2);
  await page.goto(`/sample/employees?month=${past.slice(0, 7)}`);
  const row = page.getByRole("row").filter({ hasText: "Aarav Sharma" });
  await expect(row.locator(".score-month")).toHaveText(monthLabel(past));
  await row.getByRole("link", { name: "Aarav Sharma" }).click();
  await expect(page.locator(".timeline h3").first()).toHaveText(monthLabel(past));
  await page.getByRole("link", { name: "View review" }).click();
  await expect(page.getByRole("table", { name: "Rating comparison with the previous month" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit review" })).toHaveCount(0);
});

test("portraits match across profiles and directory filters work with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sample/dashboard");
  await expect(page.getByRole("heading", { name: /Good .*Rajesh/ })).toBeVisible();
  await expect(page.locator(".desktop-sidebar .profile-avatar")).toHaveAttribute("src", /\/avatars\/rajesh-malhotra\.svg$/);
  expect(await page.locator(".cycle-card").evaluate((node) => getComputedStyle(node).animationName)).toBe("none");
  await page.getByRole("link", { name: "Employees", exact: true }).click();
  const filter = page.getByRole("combobox", { name: "Department", exact: true });
  await expect(filter.locator("option")).toHaveCount(8);
  await filter.selectOption("Operations & Supply Chain");
  await expect(page.getByText("6 of 20 employees")).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: "Aarav Sharma" });
  await expect(row.locator(".profile-avatar")).toHaveAttribute("src", /\/avatars\/aarav-sharma\.svg$/);
  await page.getByRole("textbox", { name: "Search employees" }).fill("No matching staff");
  await expect(page.getByRole("heading", { name: "No matching employees" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("20 of 20 employees")).toBeVisible();
  await row.getByRole("link", { name: "Aarav Sharma" }).click();
  const portrait = page.locator(".employee-banner .profile-avatar");
  await expect(portrait).toHaveAttribute("src", /\/avatars\/aarav-sharma\.svg$/);
  await expect.poll(() => portrait.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test("the sign-in entrance plays once and keeps the demo actions available", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Explore as Manager" })).toBeEnabled();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("crystal-entrance-sign-in"))).toBe("1");
  await page.reload();
  await expect(page.getByRole("button", { name: "Explore as Manager" })).toBeEnabled();
  await expect(page.locator("main")).not.toHaveAttribute("data-entrance", "sign-in");
});

test("the branded loader is visible during sign-in and clears when the workspace opens", async ({ page }) => {
  const auth = Promise.withResolvers<void>();
  await page.route("**/api/auth", async (route) => {
    await auth.promise;
    await route.continue();
  }, { times: 1 });
  await page.goto("/login");
  const loader = page.getByRole("status", { name: "Signing in to Crystal People" });
  await expect(loader).toHaveCount(0);
  try {
    await page.getByRole("button", { name: "Explore as Manager" }).click();
    await expect(loader).toBeVisible();
    await expect(loader.getByText("Better feedback. Stronger teams.")).toBeVisible();
  } finally {
    auth.resolve();
  }
  await expect(page).toHaveURL(/\/manager\/dashboard/);
  await expect(loader).toHaveCount(0);
});

for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`primary layouts fit at ${width}px`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") pageErrors.push(message.text()); });
    page.on("response", (response) => { if (response.status() >= 400) pageErrors.push(`${response.status()} ${new URL(response.url()).pathname}`); });
    await page.setViewportSize({ width, height: 1000 });
    const month = currentMonth();
    const { employees } = makeSampleData(month);
    const pages = ["/sample/dashboard", "/sample/employees", "/sample/employees/CP-001", `/sample/reviews?employee=${employees[0].id}`, "/sample/employee", "/sample/analytics", "/sample/copilot", "/login"];
    for (const path of pages) {
      await page.goto(path);
      await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: path }).toBeLessThanOrEqual(1);
      if (width === 320 && path === "/sample/analytics") {
        const exportActions = page.getByRole("group", { name: "Report exports" });
        const csv = exportActions.getByRole("link", { name: "Download CSV" });
        const sheetsButton = exportActions.getByRole("button", { name: "Google Sheets" });
        await sheetsButton.click();
        const sheets = page.getByRole("dialog", { name: "Google Sheets" });
        await expect(sheets).toBeInViewport({ ratio: 0.99 });
        await expect(sheets.getByText("Sample workspace")).toBeVisible();
        await expect(sheets.getByRole("button", { name: "Sync to Google Sheets" })).toHaveCount(0);
        const [csvBounds, sheetsBounds] = await Promise.all([csv.boundingBox(), sheetsButton.boundingBox()]);
        if (!csvBounds || !sheetsBounds) throw new Error("Report export buttons must be visible");
        expect(csvBounds.y).toBeCloseTo(sheetsBounds.y, 0);
      }
      if (process.env.CAPTURE_SCREENSHOTS === "true" && path === "/sample/dashboard" && (width === 1440 || width === 390)) {
        await expect(page.getByText("View chart data")).toBeVisible();
        await page.screenshot({ path: `docs/screenshots/dashboard-${width}.png`, fullPage: width === 390, animations: "disabled" });
        const timing = await page.evaluate(() => {
          const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
          return { responseStartMs: Math.round(navigation.responseStart), domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd) };
        });
        console.log("Local dashboard timing", width, timing);
      }
      if (process.env.CAPTURE_SCREENSHOTS === "true" && width === 1440 && path === "/login") {
        await page.screenshot({ path: "docs/screenshots/login-1440.png", animations: "disabled" });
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
      await expect(page.getByRole("link", { name: "Aarav Sharma", exact: true })).toBeVisible();
    }
    expect(pageErrors).toEqual([]);
  });
}
