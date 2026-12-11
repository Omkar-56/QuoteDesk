import { test, expect } from "@playwright/test";
for (const width of [1440, 390]) {
  test(
    "customer to agent to resolved ticket at " + width + "px",
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const subject = "I need a copy of my receipt";
      await page.getByLabel("Subject", { exact: true }).fill(subject);
      await page.getByLabel("Category").selectOption("Billing");
      await page
        .getByLabel("Description")
        .fill("Please send a receipt for my latest payment.");
      await page.getByRole("button", { name: "Submit ticket" }).click();
      await expect(page.getByRole("status")).toHaveText("Ticket submitted.");
      await page.getByRole("link", { name: "Agent dashboard" }).click();
      await page.getByRole("button", { name: new RegExp(subject) }).click();
      await page
        .getByLabel("Reply to customer")
        .fill("I am checking that payment.");
      await page.getByRole("button", { name: "Send reply" }).click();
      await expect(page.getByText("I am checking that payment.")).toBeVisible();
      await expect(page.locator(".metadata")).toContainText("In progress");
      await page
        .getByLabel("Reply to customer")
        .fill("Your receipt is available in Billing.");
      await page.getByLabel("Resolve ticket with this reply").check();
      await page.getByRole("button", { name: "Send reply" }).click();
      await expect(
        page.getByText("This ticket has been resolved."),
      ).toBeVisible();
      await page.getByRole("link", { name: "Customer dashboard" }).click();
      await page.reload();
      await page.getByRole("button", { name: "Resolved", exact: true }).click();
      await page.getByRole("button", { name: new RegExp(subject) }).click();
      await expect(
        page.getByText("Your receipt is available in Billing."),
      ).toBeVisible();
      await expect(
        page.getByText("This ticket has been resolved."),
      ).toBeVisible();
      await page.screenshot({ path: test.info().outputPath("customer.png") });
    },
  );
}
