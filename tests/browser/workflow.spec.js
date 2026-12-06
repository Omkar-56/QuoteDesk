import { test, expect } from "@playwright/test";
for (const [outcome, width] of [
  ["Won", 1440],
  ["Lost", 390],
]) {
  test("buyer to " + outcome + " at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "New packaging request" }),
    ).toBeVisible();
    await expect(page.getByLabel("Quantity")).toHaveValue("500");
    await expect(page.getByRole("button", {name: "Submit request"})).toBeEnabled();
    await page.screenshot({path: test.info().outputPath("buyer-form.png")});
    await page.getByLabel("Length", { exact: false }).fill("260");
    await expect(page.getByText("260 × 160 × 80 mm")).toBeVisible();
    await page.getByLabel("Delivery deadline").fill("2099-02-20");
    await page
      .getByLabel("Company", { exact: true })
      .fill("Workflow " + outcome);
    await page.getByLabel("Contact email").fill("test@example.com");
    await page.getByRole("button", { name: "Submit request" }).click();
    await page
      .getByRole("button", { name: "Open Workflow " + outcome })
      .click();
    await page.getByLabel("Quote total").fill("1250.50");
    await page.getByLabel("Follow-up date").fill("2099-02-10");
    await page.getByRole("button", { name: "Save quote" }).click();
    await expect(page.getByRole("status")).toHaveText("Quote saved.");
    await page.getByRole("combobox", { name: "Status", exact: true }).selectOption(outcome);
    await page.getByRole("button", { name: "Save quote" }).click();
    await expect(
      page.getByRole("button", { name: "Save quote" }),
    ).toBeEnabled();
    await page.reload();
    await page.getByRole("button", { name: "Sales dashboard" }).click();
    const row = page
      .getByRole("row")
      .filter({ hasText: "Workflow " + outcome });
    await expect(row.locator(".status")).toHaveText(outcome);
    await row.getByRole("button").click();
    await expect(page.getByLabel("Quote total")).toHaveValue("1250.50");
  });
}
