import { expect, test, type Page } from "@playwright/test";

const fill = async (page: Page, values: { name?: string; email?: string; phone?: string }) => {
  const form = page.locator("#site-contact-form");
  await form.scrollIntoViewIfNeeded();
  if (values.name !== undefined) await form.locator("input[name=name]").fill(values.name);
  if (values.email !== undefined) await form.locator("input[name=email]").fill(values.email);
  if (values.phone !== undefined) await form.locator("input[name=phone]").fill(values.phone);
  return form;
};

for (const [route, interest, lang] of [["/", "something-else", "en"], ["/teams", "team-portal", "en"], ["/es/leagues", "league-portal", "es"]] as const) {
  test(`${route} sends the inquiry with the page's interest`, async ({ page }) => {
    let body: Record<string, unknown> | undefined;
    await page.route("**/api/contact", async route => {
      body = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true, sent: true } });
    });
    await page.goto(route);
    const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com", phone: "(555) 123-4567" });
    await form.getByRole("button").click();
    await expect(form.locator("[data-phase=sent]")).toBeVisible();
    expect(body).toMatchObject({ name: "Ana Ruiz", email: "ana@example.com", phone: "(555) 123-4567", interest, lang, companyWebsite: "" });
    expect(typeof body?.eventId).toBe("string");
  });
}

test("the POST carries the empty honeypot field", async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await page.route("**/api/contact", route => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: { ok: true, sent: true } });
  });
  await page.goto("/");
  const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com", phone: "(555) 123-4567" });
  await form.getByRole("button").click();
  await expect(form.locator("[data-phase=sent]")).toBeVisible();
  expect(body?.companyWebsite).toBe("");
});

test("clicking Send again after a success sends nothing", async ({ page }) => {
  let posts = 0;
  await page.route("**/api/contact", route => { posts++; return route.fulfill({ json: { ok: true, sent: true } }); });
  await page.goto("/");
  const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com", phone: "(555) 123-4567" });
  const send = form.getByRole("button");
  await send.click();
  await expect(form.locator("[data-phase=sent]")).toBeVisible();
  await send.click();
  await expect(form.locator("[data-phase=sent]")).toBeVisible();
  expect(posts).toBe(1);
});

test("an unfinished form doesn't send and puts the cursor in the missing field", async ({ page }) => {
  let posts = 0;
  await page.route("**/api/contact", route => { posts++; return route.fulfill({ json: { ok: true } }); });
  await page.goto("/");
  const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com" });
  await form.getByRole("button").click();
  await expect(form.locator("input[name=phone]")).toBeFocused();
  expect(posts).toBe(0);
});

test("a refused send says why and can be sent again", async ({ page }) => {
  let posts = 0;
  await page.route("**/api/contact", route => {
    posts++;
    return route.fulfill({ status: 503, json: { ok: false, message: "Email delivery is not configured yet. Please try again later." } });
  });
  await page.goto("/");
  const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com", phone: "5551234567" });
  await form.getByRole("button").click();
  await expect(form.getByRole("alert")).toHaveText("Email delivery is not configured yet. Please try again later.");
  await expect(form.locator("[data-phase=idle]")).toBeVisible();
  expect(posts).toBe(1);

  await form.locator("input[name=phone]").fill("5559876543");
  await expect(form.getByRole("alert")).toHaveCount(0);
  await form.getByRole("button").click();
  await expect(form.getByRole("alert")).toHaveText("Email delivery is not configured yet. Please try again later.");
  expect(posts).toBe(2);
});

test("the Spanish page shows its own words when a send fails", async ({ page }) => {
  await page.route("**/api/contact", route => route.fulfill({ status: 400, json: { ok: false, message: "Please complete every field with valid information." } }));
  await page.goto("/es");
  const form = await fill(page, { name: "Ana Ruiz", email: "ana@example.com", phone: "5551234567" });
  await form.getByRole("button").click();
  await expect(form.getByRole("alert")).toHaveText("Completa todos los campos con información válida.");
});

test("without a booking calendar, Book a call goes to the contact form", async ({ page }) => {
  await page.goto("/teams");
  await page.getByRole("link", { name: "Book a call" }).first().click();
  await expect(page).toHaveURL(/#contact$/);
});
