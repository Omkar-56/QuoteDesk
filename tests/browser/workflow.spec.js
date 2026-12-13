import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

for (const width of [1440, 390]) {
  test(
    "stationery order support across three accounts at " + width + "px",
    async ({ browser, baseURL }) => {
      const contexts = [];
      async function tab() {
        const context = await browser.newContext({
          baseURL,
          viewport: { width, height: 900 },
        });
        contexts.push(context);
        const page = await context.newPage();
        await page.goto("/");
        return page;
      }
      async function login(page, username, password) {
        await page.getByLabel("Username", { exact: true }).fill(username);
        await page.getByLabel("Password", { exact: true }).fill(password);
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .click();
        await expect(
          page.getByRole("button", { name: "Sign out" }),
        ).toBeVisible();
      }
      try {
        const customer = await tab();
        await expect(
          customer.getByRole("heading", { name: "Stationery support" }),
        ).toBeVisible();
        await customer.screenshot({
          path: test.info().outputPath("signin.png"),
        });
        const username = "buyer_" + randomUUID().slice(0, 8),
          password = randomUUID();
        const subject = "Bent sketchbook cover · " + username;
        await customer
          .getByRole("button", { name: "New customer? Create an account" })
          .click();
        await customer.getByLabel("Username", { exact: true }).fill(username);
        await customer.getByLabel("Password", { exact: true }).fill(password);
        await customer
          .getByRole("button", { name: "Create account", exact: true })
          .click();
        await customer.getByLabel("Subject").fill(subject);
        await customer
          .getByLabel("Category")
          .selectOption("Damaged stationery");
        await customer.getByLabel("Order reference").fill("FS-1042");
        await customer
          .getByLabel("Description")
          .fill("The cover of my A5 sketchbook arrived bent.");
        await customer.getByRole("button", { name: "Submit ticket" }).click();
        await expect(customer.getByRole("status")).toHaveText(
          "Ticket submitted.",
        );
        await expect(customer.getByText("AI suggestion")).toHaveCount(0);
        await customer.getByRole("button", { name: "Sign out" }).click();
        const agents = [];
        for (const i of [1, 2]) {
          const staff = await tab();
          await login(
            staff,
            process.env["AGENT" + i + "_USERNAME"],
            process.env["AGENT" + i + "_PASSWORD"],
          );
          await expect(
            staff.getByRole("heading", { name: "Shared support queue" }),
          ).toBeVisible();
          await staff
            .getByRole("button", { name: new RegExp(subject) })
            .click();
          await expect(staff.locator(".thread .triage")).toContainText("Damaged item");
          await expect(staff.locator(".ticket-row.selected")).toContainText("Normal priority");
          await expect(staff.getByRole("button", {name:"Pick up ticket"})).toBeVisible();
          await expect(staff.getByLabel("Reply to customer")).toHaveCount(0);
          agents.push(staff);
        }
        const [owner, colleague] = agents;
        await owner.getByRole("button", {name:"Pick up ticket"}).click();
        await expect(owner.locator(".thread")).toContainText("Assigned to you");
        await colleague.getByRole("button", {name:"Refresh queue"}).click();
        await expect(colleague.locator(".thread")).toContainText("Read only");
        await expect(colleague.locator(".thread")).toContainText(process.env.AGENT1_USERNAME);
        await expect(colleague.getByLabel("Reply to customer")).toHaveCount(0);
        await expect(colleague.getByRole("button",{name:"Pick up ticket"})).toHaveCount(0);
        await owner.reload();
        await owner.getByRole("button",{name:new RegExp(subject)}).click();
        await owner.getByLabel("Reply to customer").fill("Replacement arranged.");
        await owner.getByLabel("Resolve ticket with this reply").check();
        await owner.getByRole("button",{name:"Send reply"}).click();
        await expect(owner.getByText("This ticket has been resolved.")).toBeVisible();
        await login(customer, username, password);
        await customer.reload();
        await customer
          .getByRole("button", { name: new RegExp(subject) })
          .click();
        await expect(customer.getByText("Replacement arranged.")).toBeVisible();
        await expect(
          customer.getByText("This ticket has been resolved."),
        ).toBeVisible();
      } finally {
        await Promise.all(contexts.map((c) => c.close()));
      }
    },
  );
}
