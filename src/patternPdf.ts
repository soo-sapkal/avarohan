import { checklist, cloth } from "./cloth";
import type { Panel } from "./pattern";
import {
  PDFDocument,
  StandardFonts,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
  grayscale,
} from "pdf-lib";
import { plan, type Pattern, type Drawing, type Point } from "./pattern";
import { dashed } from "./patternFiles";
export const pt = 72 / 25.4;
export async function pdf(
  s: Pattern,
  d: Drawing,
  full = false,
  signal?: AbortSignal,
) {
  const layout = plan(s, d, full);
  const { width, height, m, w, h, o, cols, rows, tiles } = layout;
  const panel = s.panels[s.active];
  const doc = await PDFDocument.create();
  doc.setCreationDate(new Date(0));
  doc.setModificationDate(new Date(0));
  doc.setTitle(panel.kind + " / " + panel.name + " / " + panel.revision);
  const font = await doc.embedFont(StandardFonts.Courier);
  const add = () => doc.addPage([width * pt, height * pt]);
  let page = add();
  function pos(x: number, y: number) {
    return { x: x * pt, y: (height - y) * pt };
  }
  function line(x: number, y: number, X: number, Y: number, b = 0.2, gray = 0) {
    page.drawLine({
      start: pos(x, y),
      end: pos(X, Y),
      thickness: b * pt,
      color: grayscale(gray),
    });
  }
  function text(t: string, x: number, y: number, size = 2.6) {
    page.drawText(t, { ...pos(x, y), size: size * pt, font });
  }
  function cross(x: number, y: number) {
    line(x - 2, y, x + 2, y);
    line(x, y - 2, x, y + 2);
  }
  function render(left: number, top: number, scale: number) {
    for (const mark of d.marks) {
      const [x, y] = mark.points[0];
      const projectX = (a: number) => left + scale * a,
        projectY = (a: number) => top + scale * a;
      if (mark.text) {
        text(mark.text, projectX(x), projectY(y), 3.5 * scale);
        continue;
      }
      const points = mark.points;
      const path = mark.radius
        ? circle(mark.radius)
        : points
            .map(([a, b], i) => (i ? "L" : "M") + (a - x) + " " + (b - y))
            .join(" ") + (mark.closed ? " Z" : "");
      page.drawSvgPath(path, {
        ...pos(projectX(x), projectY(y)),
        scale: scale * pt,
        borderColor: grayscale(0),
        borderWidth: 0.3,
        borderDashArray: dashed(mark) ? [4, 2] : undefined,
      });
    }
  }
  function footer(id: string) {
    const y = m + h + 4;
    text(
      (panel.kind === "Practice" ? "PRACTICE / " : "") +
        panel.name.slice(0, 16) +
        " R" +
        panel.revision.slice(0, 8) +
        " " +
        id +
        " x" +
        (panel.quantity ?? 1),
      m,
      y,
      2.2,
    );
    text(
      "Actual size / 100% - disable scaling. Check calibration.",
      m,
      y + 4,
      2.1,
    );
    if (s.calibration) {
      const x = m + w - 50;
      line(x, y, x + 50, y, 0.3);
      line(x, y - 1.5, x, y + 1.5);
      line(x + 50, y - 1.5, x + 50, y + 1.5);
      text("50 mm", x + 21, y + 4, 2.2);
    }
  }
  if (layout.overview) {
    text("ASSEMBLY OVERVIEW", m, m + 6, 4.5);
    text("Reduced scale - not a cutting template", m, m + 12);
    text(
      cols + " columns x " + rows + " rows / " + o + " mm overlap",
      m,
      m + 17,
    );
    const scale = Math.min(
      w / (w + (cols - 1) * (w - o)),
      (h - 25) / (h + (rows - 1) * (h - o)),
    );
    const top = m + 21;
    render(m, top, scale);
    for (const t of tiles) {
      const x = m + t.x * scale,
        y = top + t.y * scale;
      page.drawRectangle({
        ...pos(x, y + h * scale),
        width: w * scale * pt,
        height: h * scale * pt,
        borderWidth: 0.4,
        borderColor: grayscale(0.55),
      });
      text(
        t.id,
        x + 1,
        y + Math.min(4, h * scale * 0.25),
        Math.min(2.7, (w * scale) / 5, (h * scale) / 5),
      );
    }
    footer("MAP");
  }
  for (const [i, t] of tiles.entries()) {
    if (i || layout.overview) page = add();
    if (i % 5 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }
    page.pushOperators(
      pushGraphicsState(),
      rectangle(m * pt, (height - m - h) * pt, w * pt, h * pt),
      clip(),
      endPath(),
    );
    render(m - t.x, m - t.y, 1);
    page.pushOperators(popGraphicsState());
    if (s.marks) {
      const x = m + w,
        y = m + h;
      for (const u of [m, x])
        for (const v of [m, y]) {
          line(u, v, u + (u === m ? 3 : -3), v, 0.15, 0.5);
          line(u, v, u, v + (v === m ? 3 : -3), 0.15, 0.5);
        }
      if (o >= 5) {
        for (const u of [m + o / 2, x - o / 2])
          for (const v of [m + h * 0.25, m + h * 0.75]) cross(u, v);
        for (const v of [m + o / 2, y - o / 2])
          for (const u of [m + w * 0.25, m + w * 0.75]) cross(u, v);
      }
    }
    footer(
      full
        ? "FULL"
        : t.id + (s.numbers ? " " + (i + 1) + "/" + tiles.length : ""),
    );
  }
  return doc.save();
}
// Sixteen tangent cubic arcs keep radial error below 0.001 mm over supported sizes.
function circle(r: number) {
  const a = Math.PI / 8,
    k = (4 / 3) * Math.tan(a / 4);
  function point(i: number, f = 0): Point {
    return [
      r * (Math.cos(i * a) - f * Math.sin(i * a)),
      r * (Math.sin(i * a) + f * Math.cos(i * a)),
    ];
  }
  return (
    "M" +
    point(0).join(" ") +
    Array.from(
      { length: 16 },
      (_, i) =>
        " C" + [...point(i, k), ...point(i + 1, -k), ...point(i + 1)].join(" "),
    ).join("") +
    " Z"
  );
}
export async function checklistPdf(panel: Panel) {
  const doc = await PDFDocument.create(),
    page = doc.addPage([210 * pt, 297 * pt]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const line = (text: string, y: number, size = 11) =>
    page.drawText(text, { x: 50, y, font, size });
  line("MOR / Assembly checklist", 779, 21);
  line(panel.name + "   /   " + panel.kind, 743);
  line("Revision " + panel.revision, 722);
  line(
    "Quantity " +
      (panel.quantity ?? 1) +
      "   /   Grain along roll   /   Verify orientation",
    701,
  );
  const layout = cloth(panel);
  if (layout)
    line(
      "Total cut area " +
        layout.cut.toPrecision(5) +
        " m2" +
        (layout.across
          ? "   /   Roll length " + layout.length.toPrecision(5) + " mm"
          : ""),
      680,
    );
  if (panel.kind === "Flat circular")
    line(
      "Flat stitch diameter " +
        panel.width +
        " mm   /   Opening cut " +
        (panel.opening ?? 0) +
        " mm",
      657,
      10,
    );
  if (panel.kind === "Practice")
    line("SYNTHETIC PRACTICE PANEL - PRINT CHECKS ONLY", 657);
  checklist.forEach((item, i) => {
    const y = 608 - 48 * i;
    page.drawRectangle({
      x: 50,
      y: y - 2,
      width: 12,
      height: 12,
      borderWidth: 1,
      borderColor: grayscale(0),
    });
    page.drawText(item, { x: 74, y, font, size: 10.5 });
  });
  line("Notes", 214, 13);
  for (let i = 0; i < 4; i++)
    page.drawLine({
      start: { x: 50, y: 185 - i * 30 },
      end: { x: 536, y: 185 - i * 30 },
      thickness: 0.5,
    });
  line(
    "Recorded by ______________________________    Date ___________________",
    51,
    10,
  );
  return doc.save();
}
