import { preview, type PreviewServer } from "vite";
let server: PreviewServer;
test.beforeAll(async () => {
  server = await preview({
    preview: { host: "127.0.0.1", port: 43879, strictPort: true },
  });
});
test.afterAll(async () => {
  await server?.close();
});
import { test, expect } from "@playwright/test";
test("local project, offline reload and portable JSON", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByText("Kestrel I", { exact: true }).last().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  await page.getByText("New project").click();
  await page.getByLabel("Project name").fill("Orion");
  await page.getByLabel("identifier").fill("O1");
  await page.getByLabel("author").fill("Test");
  await page.getByText("Create project").click();
  await page.locator("nav").getByText("Rocket configuration").click();
  await page.getByLabel("Configuration revision").fill("A");
  await page.getByLabel("Recovery mass").fill("2.5");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByText("Configuration saved").waitFor();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByLabel("Recovery mass")).toHaveValue("2.5");
  const d = page.waitForEvent("download");
  await page.getByLabel("Export JSON").click();
  const path = await (await d).path();
  const fresh = await browser.newPage();
  await fresh.goto("/");
  const file = fresh.locator("input[type=file]");
  await file.setInputFiles(path);
  await fresh.getByRole("button", { name: "Import", exact: true }).click();
  await expect(fresh.locator(".hero h2")).toHaveText("Orion");
  await file.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await expect(fresh.locator("dialog")).toContainText("Import failed");
  await fresh.reload();
  await expect(fresh.locator(".hero h2")).toHaveText("Orion");
  await fresh.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => fresh.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  await fresh.close();
});
test("design, compare, invalidate and relink", async ({ page }) => {
  await page.goto("/design");
  await page.getByText("Link a rocket before saving", { exact: false }).click();
  await page.getByLabel("Configuration revision").fill("A");
  await page.locator("form").getByLabel("Recovery mass").fill("2");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByLabel("Design name").fill("Main");
  await page.getByText("Use rocket mass", { exact: false }).click();
  await page.getByLabel("Target descent").fill("4");
  await page.getByLabel("Air density").fill("1");
  await page.getByLabel("Drag coefficient").fill("1");
  const save = page.getByRole("button", { name: "Save design" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Area convention").selectOption("Projected area");
  await page.getByLabel("Coefficient source").fill("Synthetic UI fixture");
  await save.click();
  await expect(page.getByText("Revision 1 recorded")).toBeVisible();
  await page.getByText("Duplicate").click();
  await page.getByLabel("Recovery assembly").selectOption("Payload");
  await expect(page.getByLabel("Recovery mass")).toHaveValue("");
  await page.getByLabel("Recovery mass").fill("0.5");
  await page.getByLabel("Canopy type").selectOption("conical");
  await expect(page.getByLabel("Drag coefficient")).toHaveValue("");
  await save.click();
  await page.reload();
  await page.getByLabel("Compare with").selectOption({ index: 1 });
  await expect(page.getByRole("table")).toContainText("0.5");
  await page.goto("/rocket");
  await page.getByLabel("Recovery mass").fill("3");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByText("Configuration saved").waitFor();
  await page.goto("/design");
  await expect(page.getByRole("alert")).toContainText("Stale rocket inputs");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Relink & save").click();
  await expect(page.getByText("Revision 2 recorded")).toBeVisible();
  await page.getByLabel("Saved design").selectOption({ index: 2 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/studio.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const name of ["Inputs", "Canopy", "Results"]) {
    await page.getByRole("button", { name, exact: true }).click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  }
});
test("map simulation inputs and save a mass estimate", async ({ page }) => {
  await page.goto("/rocket");
  await page.getByLabel("Configuration revision").fill("B");
  await page.getByLabel("Input source").selectOption("RocketPy");
  await page.locator("summary").first().click();
  await page.getByLabel("Simulation CSV").setInputFiles({
    name: "summary.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("z,v,m,L\n500,4,3000,150"),
  });
  for (const [i, k] of [
    "Expected apogee",
    "Descent rate",
    "Rocket mass",
    "Length",
  ].entries())
    await page.getByLabel("Map " + k).selectOption(String(i));
  await page.getByLabel("CSV mass unit").selectOption("g");
  await page.getByLabel("CSV length unit").selectOption("cm");
  await page.getByText("Apply selected values").click();
  const mass = page.getByLabel(/^Rocket mass \(/),
    length = page.getByLabel(/^Length \(/);
  await expect(mass).toHaveValue("3");
  await expect(length).toHaveValue("1.5");
  await page.getByLabel("Mass unit", { exact: true }).selectOption("g");
  await expect(mass).toHaveValue("3000");
  await expect(length).toHaveValue("1.5");
  await page.getByLabel("Length unit", { exact: true }).selectOption("cm");
  await expect(length).toHaveValue("150");
  await mass.fill("2750");
  await length.fill("123.45");
  await page.getByLabel("Length unit", { exact: true }).selectOption("mm");
  await expect(length).toHaveValue("1234.5");
  await expect(mass).toHaveValue("2750");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByText("Configuration saved").waitFor();
  await page.reload();
  await expect(mass).toHaveValue("2.75");
  await expect(length).toHaveValue("1.2345");
  await page.goto("/design");
  await page.getByLabel("Design name").fill("Test");
  await page.getByLabel("Configuration type").selectOption("Dual");
  await page.getByText("Use recorded rate · 4 m/s").click();
  await page.locator(".fabric select").selectOption("0");
  await page.getByLabel("Cut fabric").fill("2");
  await page.getByLabel("Other parts").fill("30");
  await page.getByText("Save design").click();
  await page.getByText("Revision 1 recorded").waitFor();
  await page.reload();
  await expect(page.locator("output")).toContainText("182 g");
  await expect(page.getByLabel("Configuration type")).toHaveValue("Dual");
});
test("estimate with a reference snapshot, compare and suppress stale results", async ({
  page,
}) => {
  await page.goto("/rocket");
  await page.getByLabel("Configuration revision").fill("A");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByText("Configuration saved").waitFor();
  await page.goto("/library");
  await page.getByText("Add reference").click();
  await page.locator("select[name=area]").selectOption("Projected area");
  await page.locator("[name=cd]").fill("1");
  await page.locator("input[name=source]").fill("Numerical fixture only");
  await page.getByText("Save reference").click();
  await page.getByText("Numerical fixture only").waitFor();
  await page.goto("/design");
  await page.getByLabel("Design name").fill("Fixture");
  await page.getByLabel("Analysis model").selectOption({ index: 1 });
  await page.getByLabel("Configuration type").selectOption("Single");
  await page.getByLabel("Identical canopies").fill("1");
  await page.getByLabel("Project coefficient").selectOption({ index: 1 });
  for (const s of [
    "Recovery mass",
    "Air density",
    "Target descent",
    "Candidate projected area",
  ])
    await page.getByLabel(s).fill("1");
  const results = page.locator(".results dl");
  await expect(results).toContainText("19.61 m²");
  await page.getByLabel("Target descent").fill("0");
  await expect(results).toHaveCount(0);
  await page.getByLabel("Target descent").fill("1");
  await page.getByText("Save design").click();
  await page.getByText("Revision 1 recorded").waitFor();
  await page.goto("/library");
  await page.getByRole("button", { name: "Edit" }).click();
  await page.locator("[name=cd]").fill("2");
  await page.getByText("Save reference").click();
  await page.getByText(/Cd 2 ·/).waitFor();
  await page.goto("/design");
  await expect(page.locator(".side")).toContainText("Archived reference");
  await expect(results).toContainText("19.61 m²");
  await page.getByText("Duplicate").click();
  await page.getByLabel("Project coefficient").selectOption({ index: 1 });
  await page.getByText("Save design").click();
  await page.getByLabel("Compare with").selectOption({ index: 1 });
  await expect(page.locator("table")).toContainText("9.807");
  await expect(page.locator("table")).toContainText("19.61");
  await page.goto("/rocket");
  await page.getByLabel("Configuration revision").fill("B");
  await page.getByRole("button", { name: "Save configuration" }).click();
  await page.getByText("Configuration saved").waitFor();
  await page.goto("/design");
  await expect(page.locator(".results")).toContainText("Stale configuration");
  await expect(results).toHaveCount(0);
  await page.getByLabel("Compare with").selectOption({ index: 1 });
  await expect(page.locator("table")).not.toContainText("19.61");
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
test("linked records and BOM snapshots survive project transfer", async ({
  page,
  browser,
}) => {
  test.setTimeout(75000);
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const field = (key: string) =>
    page.locator('.ops dialog [name="' + key + '"]');
  const save = async (kind: string) => {
    await click("Save " + kind);
    await expect(page.locator(".ops dialog")).not.toBeVisible();
  };
  await page.goto("/materials");
  await click("Ripstop nylon · 76 gsm");
  await save("material");
  await page.goto("/architecture");
  await click("Add assembly");
  await field("name").fill("Primary");
  await save("assembly");
  await page.getByRole("button", { name: /^Components/ }).click();
  await click("Add component");
  await field("name").fill("Canopy");
  await field("assembly").selectOption({ index: 1 });
  await field("material").selectOption({ index: 1 });
  await save("component");
  await expect(page.locator(".map")).toContainText("Canopy");
  await page.screenshot({
    path: "test-results/architecture.png",
    fullPage: true,
  });
  await page.goto("/bom");
  await click("Add BOM line");
  await field("material").selectOption({ index: 1 });
  await field("component").selectOption({ index: 1 });
  await field("quantity").fill("2.5");
  await field("unit").fill("m²");
  await save("BOM line");
  await page.goto("/materials");
  await click("Edit Ripstop nylon 76 gsm");
  await field("name").fill("Updated fabric");
  await save("material");
  await page.goto("/bom");
  await expect(page.locator(".opitem")).toContainText("Ripstop nylon 76 gsm");
  await page.goto("/inventory");
  await click("Add asset");
  await field("name").fill("Canopy");
  await field("serial").fill("ABC-1");
  await field("component").selectOption({ index: 1 });
  await save("asset");
  await page.getByRole("button", { name: /Service log/ }).click();
  await click("Add service entry");
  await field("asset").selectOption({ index: 1 });
  await field("name").fill("Repair");
  await field("date").fill("2026-02-01");
  await save("service entry");
  await page.goto("/fmea");
  await click("Add risk");
  await field("component").selectOption({ index: 1 });
  await field("name").fill("Test failure mode");
  await field("severity").fill("3");
  await field("occurrence").fill("2");
  await field("detection").fill("4");
  await save("risk");
  await expect(page.locator(".opitem strong")).toContainText("24");
  const dl = page.waitForEvent("download");
  await page.getByLabel("Export JSON").click();
  const fresh = await browser.newPage();
  await fresh.goto("/");
  await fresh
    .locator("input[type=file]")
    .setInputFiles(await (await dl).path());
  await fresh.getByRole("button", { name: "Import", exact: true }).click();
  await fresh.goto("/fmea");
  await expect(fresh.locator(".opitem")).toContainText("Primary / Canopy");
  await fresh.goto("/architecture");
  await fresh.getByRole("button", { name: /^Components/ }).click();
  fresh.once("dialog", (d) => d.accept());
  await fresh.getByLabel("Delete Canopy").click();
  await expect(fresh.getByRole("alert")).toContainText("Reassign");
  await fresh.close();
});
test("flight mapping, overlay, time filtering and export", async ({ page }) => {
  await page.goto("/flights");
  for (const file of ["First", "Second"]) {
    await page.locator(".ops input[type=file]").setInputFiles({
      name: file + ".csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        file === "First"
          ? "time,height,other\n0,1,unused\n1,3,B\n2,1,C"
          : "time,height,other\n0,1,unused\n1,4,B\n2,2,C",
      ),
    });
    await page.getByLabel("Source", { exact: true }).fill("OpenRocket");
    await page.getByLabel("Time basis").fill("launch");
    await page.locator("[name=time]").selectOption("0");
    await page.getByLabel("Map height").selectOption("Altitude");
    await page.getByLabel("height unit").fill("m");
    await page.getByText("Import dataset").click();
    await expect(page.locator(".chart")).toContainText(file);
  }
  await page.getByLabel("Compare with").selectOption({ index: 1 });
  await expect(page.locator(".chart")).toContainText("First");
  await page.screenshot({ path: "test-results/analysis.png", fullPage: true });
  await page.getByLabel("From (s)").fill("1");
  await expect(page.locator(".chart")).toContainText("2 rows");
  const dl = page.waitForEvent("download");
  await page.getByText("Filtered CSV").click();
  await (await dl).saveAs("test-results/filtered.csv");
  await page.screenshot({ path: "test-results/flight.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [
    "/flights",
    "/architecture",
    "/materials",
    "/inventory",
    "/fmea",
    "/bom",
  ]) {
    await page.goto(path);
    await page.locator(".ops").waitFor();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  }
});
import { example } from "./src/reportFixture";
import { encode } from "./src/project";
import { reports, type Report } from "./src/report";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
test("generate all technical PDFs from a portable project", async ({
  page,
}, info) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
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
  for (const type of Object.keys(reports) as Report[]) {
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
  await page.goto("/reports");
  await page.locator(".reports").waitFor();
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
