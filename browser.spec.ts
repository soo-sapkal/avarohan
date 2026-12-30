import { preview, type PreviewServer } from "vite";
let server: PreviewServer;
test.beforeAll(async () => {
  server = await preview({
    preview: {
      host: "127.0.0.1",
      port: Number(process.env.MOR_TEST_PORT ?? 43879),
      strictPort: true,
    },
  });
});
test.afterAll(async () => {
  await server?.close();
});
import { test, expect } from "@playwright/test";
import { type Page } from "@playwright/test";
import { decode } from "./src/project";
async function saveNew(page: Page, name: string) {
  await page.getByRole("button", { name: "Save design" }).click();
  await page.getByLabel("Design name").fill(name);
  await page.getByRole("button", { name: "Save", exact: true }).click();
}
test("blank start, estimate, two parachutes, independent drawings and offline reload", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.locator("nav a")).toHaveCount(4);
  await expect(page.getByText("New draft")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/" + info.project.name + "-design.png",
    fullPage: true,
  });
  await page.getByLabel("Recovery mass").fill("2");
  await page.locator(".travel .pink").click();
  await page.getByLabel("Target descent").fill("4");
  await page.getByLabel("Air density").fill("1");
  await page.getByLabel("Drag coefficient").fill("1");
  await page.getByLabel("Coefficient source").fill("Synthetic demo");
  await page.locator(".travel .pink").click();
  await expect(page.locator(".results")).toContainText("2.452");
  await saveNew(page, "Main");
  await page.getByText(/Manage designs/).click();
  await page.getByText("Duplicate").click();
  await page.getByLabel("Recovery mass").fill("0.5");
  await saveNew(page, "Payload");
  await page.getByLabel("Compare with").selectOption({ index: 1 });
  await expect(page.locator(".comparison")).toContainText("Main");
  await page.getByLabel("Saved design").selectOption({ label: "Main" });
  await expect(page.getByLabel("Recovery mass")).toHaveValue("2");
  await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "Manufacture" }).click();
  await page
    .getByRole("combobox", { name: "Drawing set", exact: true })
    .selectOption({ label: "Main" });
  await page.getByLabel("Paper").selectOption("A3");
  await page
    .getByRole("combobox", { name: "Drawing set", exact: true })
    .selectOption({ label: "Payload" });
  await expect(page.getByLabel("Paper")).toHaveValue("A4");
  await page
    .getByRole("combobox", { name: "Drawing set", exact: true })
    .selectOption({ label: "Main" });
  await expect(page.getByLabel("Paper")).toHaveValue("A3");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.context().setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Manufacture." }),
  ).toBeVisible();
  await page.context().setOffline(false);
});
test("summary mapping, mobile navigation and portable history", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto("/");
  await page.getByText("Import CSV").click();
  await page
    .getByLabel("Simulation CSV")
    .setInputFiles("docs/manual/examples/summary.csv");
  for (const [i, k] of [
    "Expected apogee",
    "Descent rate",
    "Rocket mass",
    "Length",
  ].entries())
    await page.getByLabel("Map " + k).selectOption(String(i));
  await page.getByLabel("CSV mass unit").selectOption("g");
  await page.getByLabel("CSV length unit").selectOption("mm");
  await page.getByText("Apply selected values").click();
  await expect(page.getByLabel(/^Rocket mass \(/)).toHaveValue("2.5");
  await expect(page.getByLabel(/^Length \(/)).toHaveValue("1.2");
  page.once("dialog", (d) => d.accept());
  await page.getByText(/Use rocket mass/).click();
  await page.locator(".travel .pink").click();
  await page.getByText(/Use recorded rate/).click();
  await page.locator(".travel button").first().click();
  await saveNew(page, "Demo");
  await page.getByLabel("Recovery mass").fill("3");
  await page.getByText("Save design", { exact: true }).first().click();
  await page.screenshot({
    path: "test-results/" + info.project.name + "-mobile.png",
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  const wait = page.waitForEvent("download");
  await page.getByLabel("Export JSON").click();
  const raw = await readFile(await (await wait).path(), "utf8");
  const result = decode(raw);
  expect(result.history?.[0].before.designs[0].inputs.mass).toBe(2.5);
  expect(result.designs[0].inputs.mass).toBe(3);
  await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "My designs" }).click();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "demo.json",
      mimeType: "application/json",
      buffer: Buffer.from(raw),
    });
  await page.getByText("Import as copy").click();
  await expect(page.getByLabel("Recovery mass")).toHaveValue("3");
});
test("legacy JSON retains records on edit and auto backup", async ({
  page,
}) => {
  const old = example();
  await page.goto("/projects");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "legacy.json",
      mimeType: "application/json",
      buffer: Buffer.from(encode(old)),
    });
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByText(/Manage designs/).click();
  await page.getByLabel("Design name").fill("Changed");
  await page.getByRole("button", { name: "Save design" }).click();
  const wait = page.waitForEvent("download");
  await page.getByLabel("Export JSON").click();
  const result = decode(await readFile(await (await wait).path(), "utf8"));
  expect(result.operations).toEqual(old.operations);
  expect(result.pattern).toEqual(old.pattern);
  expect(result.history?.[0].before.designs).toEqual(old.designs);
  await page.goto("/projects");
  await expect(page.getByText("Original backup")).toBeVisible();
});
test("pattern studio annotations, imports, print settings and downloads", async ({
  page,
}) => {
  await page.goto("/patterns");
  await page.getByRole("button", { name: "Export PDF" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/pattern.png", fullPage: true });
  const download = page.waitForEvent("download");
  await page.getByText("Export PDF").click();
  await (await download).saveAs("test-results/pattern.pdf");
  await page.getByLabel("3D sheet").click();
  await expect(page.getByLabel("3D flat sheet inspection")).toBeVisible();
  await page.getByLabel("Tilt up").click();
  await page.getByLabel("3D sheet").click();
  await page.getByLabel("Add note").click();
  page.once("dialog", (d) => d.accept("Test label"));
  await page.locator(".canvas").click();
  await expect(page.locator(".canvas")).toContainText("Test label");
  await page.getByText("Undo").click();
  await expect(page.locator(".canvas")).not.toContainText("Test label");
  await page.getByLabel("Paper", { exact: false }).selectOption("A3");
  await page.reload();
  await expect(page.getByLabel("Paper")).toHaveValue("A3");
  page.once("dialog", (d) => d.accept());
  await page.locator(".patterns input[type=file]").setInputFiles({
    name: "fixture.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="200mm" viewBox="0 0 150 200"><polygon id="Alpha" points="0,0 120,40 80,190"/></svg>',
    ),
  });
  await expect(page.locator(".settings").first()).toContainText(
    "Original coordinates",
  );
  await page.getByLabel("Format").selectOption("SVG");
  const svg = page.waitForEvent("download");
  await page.getByText("Export SVG").click();
  expect((await svg).suggestedFilename()).toContain(".svg");
  await page.reload();
  await expect(page.getByLabel("Format")).toHaveValue("SVG");
  await page.getByText("Flat disk", { exact: true }).click();
  await page.getByLabel("Stitch diameter").fill("250");
  await page.getByLabel("Format").selectOption("Full-size PDF");
  const disk = page.waitForEvent("download");
  await page.getByText("Export PDF").click();
  await (await disk).saveAs("test-results/disk.pdf");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
import { example } from "./src/reportFixture";
import { encode } from "./src/project";
import { reports, type Report } from "./src/report";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
test("generate retained PDFs from a portable project", async ({
  page,
}, info) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "example.json",
      mimeType: "application/json",
      buffer: Buffer.from(encode(example())),
    });
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.goto("/reports");
  await page.locator(".reports").waitFor();
  await page.screenshot({
    path: "test-results/" + info.project.name + "-reports.png",
    fullPage: true,
  });
  for (const type of ["parachute", "manufacturing"] as Report[]) {
    await page
      .locator(".report-list button")
      .filter({ hasText: reports[type] })
      .click();
    const dl = page.waitForEvent("download", { timeout: 12000 });
    await page.getByText("Download PDF").click();
    const path = "test-results/" + info.project.name + "-" + type + ".pdf";
    await (await dl).saveAs(path);
    const doc = await PDFDocument.load(await readFile(path));
    expect(doc.getPage(0).getWidth()).toBeCloseTo((210 * 72) / 25.4);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(
      type === "manufacturing" ? 6 : type === "bom" ? 2 : 1,
    );
  }
});
test("keyboard, accessibility and storage failure", async ({ page }) => {
  await page.goto("/");
  await page.locator(".studio").waitFor();
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to workspace")).toBeFocused();
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("storage");
  await expect(page.getByText("Back up current project")).toBeVisible();
});
test("size and check, physical units, spill hole and saved direction", async ({
  page,
}, info) => {
  await page.goto("/");
  const value = (label: string) => page.getByLabel(label, { exact: true });
  const result = page.locator(".results");
  await value("Recovery mass (kg)").fill("2");
  await value("Descending mass units").selectOption("g");
  await expect(value("Recovery mass (g)")).toHaveValue("2000");
  await page.locator(".travel .pink").click();
  await value("Target descent (m/s)").fill("4");
  await value("Air density (kg/m³)").fill("1");
  await value("Drag coefficient (Cd)").fill("1");
  await value("Coefficient source").fill("Synthetic only");
  await page.locator(".travel .pink").click();
  await expect(result).toContainText("2.452");
  await page.locator(".travel button").first().click();
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(value("Target descent (m/s)")).toHaveCount(0);
  await page.getByLabel("Known projected area").fill("2");
  await page.locator(".travel .pink").click();
  await expect(result).toContainText("4.429");
  await page.locator(".travel button").first().click();
  await page.getByLabel("Known measurement").selectOption("dimensions");
  await expect(result).toHaveCount(0);
  await value("Dimension unit").selectOption("mm");
  await value("Projected diameter (mm)").fill("2000");
  await value("Dimension unit").selectOption("cm");
  await expect(value("Projected diameter (cm)")).toHaveValue("200");
  await page
    .getByLabel("Spill hole", { exact: false })
    .first()
    .selectOption("percent");
  await page.getByLabel(/Hole diameter \/ projected diameter/).fill("10");
  await expect(result.locator("dl")).toHaveCount(0);
  await page.getByRole("checkbox", { name: /My Cd source/ }).check();
  await page.locator(".travel .pink").click();
  await expect(result).toContainText("0.03142");
  await page.getByText("View formula").click();
  await expect(page.locator(".formula")).toContainText("9.80665");
  await page.getByText("View formula").click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/" + info.project.name + "-phase2.png",
    fullPage: true,
  });
  await saveNew(page, "Checked");
  await page.reload();
  await page.locator(".travel .pink").click();
  await page.locator(".travel .pink").click();
  await expect(result).toContainText("0.03142");
  await page.locator(".travel button").first().click();
  await page.getByLabel(/Hole diameter \/ projected diameter/).fill("101");
  await expect(result.locator("dl")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Save design" }),
  ).toBeDisabled();
  await page.getByLabel("Canopy type").selectOption("toroidal");
  await expect(value("Drag coefficient (Cd)")).toHaveValue("");
  await expect(page.getByLabel(/Hole diameter \//)).toHaveCount(0);
  await page.getByLabel("Canopy type").selectOption("parafoil");
  await page.locator(".travel .pink").click();
  await expect(result).toContainText("Catalogue only");
});
test("non-circular ideal geometry, coefficient invalidation and small screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto("/design");
  await page.getByLabel("Recovery mass").fill("2");
  await page.locator(".travel .pink").click();
  await page.getByLabel("Canopy type").selectOption("cruciform");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await page.getByLabel("Known measurement").selectOption("dimensions");
  await page.getByLabel("Tip-to-tip span (m)").fill("3");
  await page.getByLabel("Arm width (m)").fill("1");

  await page.getByLabel("Air density").fill("1");
  await page.getByLabel("Drag coefficient").fill("1");
  await page.getByLabel("Coefficient source").fill("Synthetic cross");
  await page.getByRole("checkbox", { name: /My Cd source/ }).check();
  await page.locator(".travel .pink").click();
  await expect(page.locator(".results")).toContainText("5.000 m²");
  await page.getByText("View formula").click();
  await expect(page.locator(".formula")).toContainText("2 × 3 × 1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.locator(".travel button").first().click();
  await page.getByLabel("Arm width (m)").fill("1.5");
  await expect(page.locator(".results dl")).toHaveCount(0);
  await expect(
    page.getByRole("checkbox", { name: /My Cd source/ }),
  ).not.toBeChecked();
});
test("interactive canopy, colour and dimension persistence", async ({
  page,
}, info) => {
  await page.goto("/design");
  await page.getByLabel("Recovery mass").fill("2");
  await page.locator(".travel .pink").click();
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await page.getByLabel("Known measurement").selectOption("dimensions");
  await page.getByLabel("Projected diameter (m)").fill("2");

  await page
    .getByLabel("Spill hole", { exact: false })
    .first()
    .selectOption("percent");
  await page.getByLabel(/Hole diameter \/ projected diameter/).fill("18");
  await page.getByLabel("Air density").fill("1");
  await page.getByLabel("Drag coefficient").fill("1");
  await page.getByLabel("Coefficient source").fill("Synthetic");
  await page.getByRole("checkbox", { name: /My Cd source/ }).check();
  await page.locator(".travel .pink").click();
  await page.locator(".travel .pink").click();
  await page.getByLabel("Design name").fill("Colour demo");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Construction notes", { exact: true }).click();
  await page.getByLabel("Gore count").fill("8");
  await page.getByLabel("Suspension line count").fill("10");
  await page.getByRole("button", { name: "Dimensions", exact: true }).click();
  await expect(page.locator(".live table")).toContainText("10");
  await expect(page.locator(".live table")).toContainText("0.36");
  await page.getByRole("button", { name: "Colours", exact: true }).click();
  await page.getByLabel("Gore colour index").selectOption("2");
  await page.getByLabel("Apply #6563df").click();
  await page.getByRole("button", { name: "Colours", exact: true }).click();
  const canvas = page.locator(".live canvas");
  await expect(page.locator(".live")).not.toContainText("Loading 3D", {
    timeout: 20000,
  });
  if (await canvas.isVisible()) {
    await page.getByRole("button", { name: "Top", exact: true }).click();
    const top = await canvas.screenshot();
    await page.getByRole("button", { name: "Side", exact: true }).click();
    expect(top.equals(await canvas.screenshot())).toBe(false);
    await canvas.press("ArrowLeft");
    await page.getByLabel("Zoom canopy in").click();
    await page.getByLabel("Fit canopy").click();
    await page.getByRole("button", { name: "Top", exact: true }).click();
    await page
      .locator(".plate")
      .screenshot({ path: "test-results/" + info.project.name + "-3d.png" });
  } else await expect(page.locator(".live")).toContainText("3D unavailable");
  await page.getByRole("button", { name: "Save design" }).click();
  await page.getByText(/Open pattern editor/).click();
  await expect(page.getByLabel("Panel", { exact: true })).toBeVisible();
  await page.locator(".travel .pink").click();
  await page.getByText(/Print a cutting pattern/).click();
  await page.getByText("Paper, margins & file name").click();
  await page
    .getByRole("combobox", { name: "Paper", exact: true })
    .selectOption("A3");
  await expect(page.getByText("Export PDF", { exact: true })).toBeVisible();
  await page.getByText("Generate a report").click();
  await expect(page.locator(".reports")).toBeVisible();

  await page.reload();
  await page.locator(".travel .pink").click();
  await page.locator(".travel .pink").click();
  await page.locator(".travel .pink").click();
  await page.getByRole("button", { name: "Colours", exact: true }).click();
  await page.getByLabel("Gore colour index").selectOption("2");
  await expect(page.getByLabel("Apply #6563df")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("static illustration without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === "webgl2") return null;
      return original.apply(this, [kind, ...args] as never);
    } as typeof original;
  });
  await page.goto("/design");
  await expect(page.locator(".live")).toContainText("3D unavailable", {
    timeout: 16000,
  });
  await expect(page.locator(".live .canopy")).toBeVisible();
});
test("flat opening and panel layout with checklist", async ({ page }, info) => {
  await page.goto("/patterns");
  await page.getByText("Flat disk", { exact: true }).click();
  await page.getByLabel("Stitch diameter").fill("180");
  await page.getByLabel("Flat opening cut").fill("40");
  await page.locator(".layout summary").click();
  await page.getByLabel("Quantity").fill("5");
  await page.getByLabel("Usable fabric width").fill("415");
  await expect(page.locator(".layout")).toContainText("0.249 m²");
  await page
    .locator(".layout")
    .screenshot({ path: "test-results/" + info.project.name + "-layout.png" });
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Checklist PDF" }).click();
  expect((await file).suggestedFilename()).toContain("MOR-checklist");
  await page.reload();
  await expect(page.getByLabel("Flat opening cut")).toHaveValue("40");
  await page.getByLabel("Flat opening cut").fill("200");
  await expect(page.getByRole("button", { name: "Export PDF" })).toBeDisabled();
});
