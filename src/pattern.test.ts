import { it, expect } from "vitest";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { initial, drawing, plan, sheets, practice } from "./pattern";
import { svg, dxf, csv } from "./patternFiles";
import { pdf, pt } from "./patternPdf";
import { create, encode, decode } from "./project";
const s = initial(),
  d = drawing(practice(), s.visible);
for (const paper of [
  "A4",
  "A3",
  "Custom",
  "A5",
  "Letter",
  "A0",
  "A1",
  "A2",
] as const)
  for (const wide of [false, true]) {
    it(paper + (wide ? " landscape" : " portrait"), async () => {
      const settings = { ...s, paper, wide, width: 205, height: 350 };
      const dims = paper === "Custom" ? [205, 350] : [...sheets[paper]];
      if (wide) dims.reverse();
      const pages = (await PDFDocument.load(await pdf(settings, d))).getPages();
      expect(pages.length).toBe(plan(settings, d).pages);
      for (const p of pages) {
        expect(p.getMediaBox().width / pt).toBeCloseTo(dims[0], 7);
        expect(p.getMediaBox().height / pt).toBeCloseTo(dims[1], 7);
      }
    });
  }
it("actual PDF operators contain 50 mm calibration, viewport clip and matching tile origins", async () => {
  const pages = (await PDFDocument.load(await pdf(s, d))).getPages();
  const l = plan(s, d);
  expect(l.tiles).toHaveLength(4);
  expect(l.tiles[1].x).toBe(178);
  expect(l.tiles[2].y).toBe(251);
  for (const [i, page] of pages.slice(1).entries()) {
    const bytes = decodePDFRawStream(
      (page.node.Contents() as import("pdf-lib").PDFArray).lookup(
        0,
        PDFRawStream,
      ),
    ).decode();
    const raw = new TextDecoder().decode(bytes);
    expect(raw).toContain(
      [10 * pt, 24 * pt, 190 * pt, 263 * pt, "re"].join(" ") + "\nW\nn",
    );
    expect(raw).toContain([pt, 0, 0, -pt, 0, 0, "cm"].join(" "));
    const [x, y] = d.marks[0].points[0];
    expect(raw).toContain(
      [
        1,
        0,
        0,
        1,
        (10 - l.tiles[i].x + x) * pt,
        (297 - (10 - l.tiles[i].y + y)) * pt,
        "cm",
      ].join(" "),
    );
    const paths = [
      ...raw.matchAll(/([\d.]+) ([\d.]+) m\n([\d.]+) ([\d.]+) l/g),
    ];
    expect(
      paths.some(
        ([, a, b, c, e]) => b === e && Math.abs((+c - +a) / pt - 50) < 1e-6,
      ),
    ).toBe(true);
  }
});
it("single page, full size, and pagination safeguards", async () => {
  expect(plan({ ...s, paper: "A0" }, d).tiles.length).toBe(1);
  const doc = await PDFDocument.load(await pdf(s, d, true));
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).getWidth() / pt).toBeCloseTo(d.width + 20);
  for (const settings of [
    { margin: 90 },
    { overlap: 190 },
    { overlap: -1 },
    { overlap: 189.99 },
  ])
    expect(() => plan({ ...s, ...settings }, d)).toThrow();
});
it("preserves source coordinates and uses physical units across downloads", () => {
  const p = practice();
  p.notes.push({ x: 30, y: 40, text: "A & B" });
  const before = JSON.stringify(p);
  const view = drawing(p, s.visible);
  expect(svg(view, p)).toContain("A &amp; B");
  expect(svg(view, p)).toContain('height="464mm"');
  expect(dxf(view)).toContain("$INSUNITS\r\n70\r\n4");
  expect(csv(p, view)).toContain("canvas_width_mm");
  expect(JSON.stringify(p)).toBe(before);
  const project = {
    ...create("Test", "T", "Team"),
    pattern: { ...s, panels: [p] },
  };
  expect(decode(encode(project))).toEqual(project);
});
it("disk allowance is radial and has no effect on the stitch edge", () => {
  const panel = {
    ...practice(),
    kind: "Flat circular" as const,
    width: 250,
    seam: 10,
  };
  const d = drawing(panel, s.visible);
  expect(d.marks.find((m) => m.layer === "Cut")?.radius).toBe(135);
  expect(d.marks.find((m) => m.layer === "Stitch")?.radius).toBe(125);
  expect(d.width).toBe(274);
  expect(d.height).toBe(274);
  expect(svg(d, panel)).toContain('r="135"');
});
it("cancel before rendering the first tile", async () => {
  const task = new AbortController();
  task.abort();
  await expect(pdf(s, d, false, task.signal)).rejects.toThrow();
});
