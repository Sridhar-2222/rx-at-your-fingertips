import { test, expect } from "@playwright/test";
test("sample workspace supports navigation and contact entry", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /Explore the sample workspace/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("desktop.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "View customers" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sample Sunrise Traders");
  await page.getByRole("button", { name: "Add sample contact" }).click();
  await expect(
    page.getByRole("cell", { name: "Sample Sunrise Traders" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Packing cartons" }),
  ).toBeVisible();
});
test("private pages fail closed without database configuration", async ({
  page,
}) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/auth\?message=setup/);
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeDisabled();
});
test("mobile sample has no horizontal page overflow and usable navigation", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/demo");
  await page.screenshot({
    path: testInfo.outputPath("mobile.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Customer Vault", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A place for business documents" }),
  ).toBeVisible();
});
test("unauthenticated API writes fail and responses are private", async ({
  request,
}) => {
  const response = await request.post("/api/businesses", {
    headers: { origin: "https://attacker.example" },
    data: { name: "Attack" },
  });
  expect(response.status()).toBe(403);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const unauth = await request.get(
    "/api/businesses/00000000-0000-4000-8000-000000000001/contacts",
  );
  expect(unauth.ok()).toBe(false);
});

test("business page sample can be edited without publishing", async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('link', { name: 'Business page', exact: true }).click();
  await page.getByLabel('Business name', { exact: true }).fill('Sample Local Services');
  await page.getByLabel('Location', { exact: true }).fill('Karimnagar');
  await page.getByRole('button', { name: 'Update sample preview' }).click();
  await expect(page.getByRole('heading', { name: 'Sample Local Services' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('this visit only');
  await page.reload();
  await page.getByRole('link', { name: 'Business page', exact: true }).click();
  await expect(page.getByLabel('Business name', { exact: true })).toHaveValue('Sample Horizon Trading');
});

test("sample catalogue accepts products and services", async ({page}) => {
  await page.goto('/demo');
  await page.getByRole('link', {name:'Catalogue',exact:true}).click();
  await page.getByLabel('Item name',{exact:true}).fill('Sample installation');
  await page.getByRole('combobox', {name:/Item type/}).selectOption('service');
  await page.getByLabel('Price (₹)',{exact:true}).fill('250.50');
  await page.getByRole('button',{name:'Add sample item'}).click();
  await expect(page.getByRole('heading',{name:'Sample installation'})).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Nothing has been published');
});

test("business and role previews show appropriate tasks and working sample links",async({page})=>{
  await page.goto('/demo/workspaces');
  await page.getByLabel('Business type',{exact:true}).selectOption('Hotels');
  await page.getByLabel('Sample role',{exact:true}).selectOption('staff');
  await expect(page.getByRole('heading',{name:'Staff home',exact:true})).toBeVisible();
  const home=page.getByRole('region',{name:'Your workspace'});
  await expect(home.getByRole('link',{name:/Expenses/})).toHaveCount(0);
  await expect(home.getByRole('link',{name:/Staff & roles/})).toHaveCount(0);
  await page.getByText('Industry features still to build',{exact:true}).click();
  await expect(page.getByText('Rooms and reservations — Pending',{exact:true})).toBeVisible();
  await home.getByRole('link',{name:/Customers & suppliers/}).click();
  await expect(page.getByRole('heading',{name:'Customers & suppliers',exact:true})).toBeVisible();
});
