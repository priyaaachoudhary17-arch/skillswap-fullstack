import { test, expect, type Page } from "@playwright/test";

async function switchMember(page: Page, name: string) {
  await page.getByRole("button", { name: "Switch demo member" }).click();
  await page.locator(".member-menu").getByRole("button", { name: new RegExp(name) }).click();
}

test("landing page displays enrollment ID without a sign-in page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("2601040014", { exact: true }).first()).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("heading", { name: /teach what/i })).toBeVisible();
  await expect(page.getByLabel(/email|password/i)).toHaveCount(0);
});

test("marketplace loads at least twelve offers and combined filters", async ({ page }) => {
  await page.goto("/marketplace");
  await expect(page.locator(".offer-card")).toHaveCount(12, { timeout: 30000 });
  await expect(page.getByRole("combobox", { name: "Filter by category" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Filter by level" })).toBeVisible();
});

test("Priya can book a three-credit session and see the persisted receipt", async ({ page }) => {
  await page.goto("/marketplace");
  await switchMember(page, "Priya Sharma");
  await page.locator(".offer-card").filter({ hasText: "Python Fundamentals" }).click();
  await page.locator(".slot-option").first().click();
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page).toHaveURL(/\/booking\//, { timeout: 30000 });
  await expect(page.getByText("Booking confirmed")).toBeVisible();
  await expect(page.locator(".receipt")).toContainText("−3 CR");
  await page.getByRole("link", { name: /view wallet/i }).click();
  await expect(page.locator(".wallet-number")).toContainText("7");
});

test("Mira receives the rounded-down late cancellation refund", async ({ page }) => {
  await page.goto("/sessions");
  await switchMember(page, "Mira Shah");
  const session = page.locator(".session-card").filter({ hasText: "UI Design with Figma" });
  await expect(session).toBeVisible();
  await session.getByRole("button", { name: /cancel session/i }).click();
  await expect(page.locator(".refund-breakdown")).toContainText("+1 CR");
  await page.locator(".modal-actions").getByRole("button", { name: /confirm cancellation/i }).click();
  await expect(session).toContainText("Refunded 1 of 3 credits", { timeout: 30000 });
});

test("Mira receives a full cancellation refund outside the two-hour window", async ({ page }) => {
  await page.goto("/sessions");
  await switchMember(page, "Mira Shah");
  const session = page.locator(".session-card").filter({ hasText: "Python Fundamentals" }).filter({ hasText: "2 CR" });
  await expect(session).toBeVisible();
  await session.getByRole("button", { name: /cancel session/i }).click();
  await expect(page.locator(".refund-breakdown")).toContainText("+2 CR");
  await page.locator(".modal-actions").getByRole("button", { name: /confirm cancellation/i }).click();
  await expect(session).toContainText("Refunded 2 of 2 credits", { timeout: 30000 });
});

test("Aarav can complete a started session and Mira can rate it once", async ({ page }) => {
  await page.goto("/mentor");
  await switchMember(page, "Aarav Mehta");
  const booking = page.locator(".mentor-booking").filter({ hasText: "Python Fundamentals" }).filter({ hasText: "3 CR" });
  await expect(booking).toBeVisible();
  await booking.getByRole("button", { name: /mark completed/i }).click();
  await expect(page.locator(".success-banner")).toContainText("credits have been transferred", { timeout: 30000 });
  await switchMember(page, "Mira Shah");
  await page.goto("/sessions");
  const session = page.locator(".session-card").filter({ hasText: "Python Fundamentals" }).filter({ hasText: "3 CR" });
  await expect(session).toContainText("COMPLETED");
  await session.getByRole("button", { name: "Rate 5 stars" }).click();
  await expect(session).toContainText("Rated 5/5", { timeout: 30000 });
});

test("Kabir's fourth active booking is blocked at the three-booking cap", async ({ page }) => {
  await page.goto("/marketplace");
  await switchMember(page, "Kabir Joshi");
  await page.locator(".offer-card").filter({ hasText: "Python Fundamentals" }).click();
  await page.locator(".slot-option").first().click();
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page.locator(".inline-error")).toContainText("three active bookings", { timeout: 30000 });
});

test("Dev's overlapping booking is blocked", async ({ page }) => {
  await page.goto("/marketplace");
  await switchMember(page, "Dev Malhotra");
  await page.locator(".offer-card").filter({ hasText: "Guitar Chords for Beginners" }).click();
  await page.locator(".slot-option").first().click();
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page.locator(".inline-error")).toContainText("overlaps another active booking", { timeout: 30000 });
});

test("own offers and fully booked offers cannot be booked", async ({ page }) => {
  await page.goto("/marketplace");
  await switchMember(page, "Priya Sharma");
  await page.locator(".offer-card").filter({ hasText: "Excel Shortcuts Clinic" }).click();
  await expect(page.getByText("Fully booked").first()).toBeVisible();
  await expect(page.locator(".booking-submit")).toBeDisabled();
  await page.goto("/marketplace");
  await switchMember(page, "Dev Malhotra");
  await page.locator(".offer-card").filter({ hasText: "Excel Essentials" }).click();
  await expect(page.locator(".inline-note")).toContainText("cannot book your own skill");
  await expect(page.getByRole("button", { name: /confirm booking/i })).toBeDisabled();
});

test("Mira's insufficient balance is rejected", async ({ page }) => {
  await page.goto("/marketplace");
  await switchMember(page, "Mira Shah");
  await page.locator(".offer-card").filter({ hasText: "Calculus, Visualized" }).click();
  await page.locator(".slot-option").first().click();
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page.locator(".inline-error")).toContainText("need 5 credits", { timeout: 30000 });
});

test("demo changes survive a refresh and reset the local workspace", async ({ page }) => {
  await page.goto("/wallet");
  await switchMember(page, "Mira Shah");
  const before = await page.locator(".wallet-number").innerText();
  await page.reload();
  await expect(page.locator(".wallet-number")).toHaveText(before);
  const context = await page.evaluate(async () => (await (await fetch("/api/v1/demo/context")).json()).data);
  expect(context.members.find((m: { id: string }) => m.id === context.activeMemberId)?.display_name).toBe("Mira Shah");
});
