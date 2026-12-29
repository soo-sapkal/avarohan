import { PDFDocument, grayscale, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import normal from "@fontsource/tinos/files/tinos-latin-400-normal.woff?url";
import bold from "@fontsource/tinos/files/tinos-latin-700-normal.woff?url";
import { buildReport, type Report } from "./report";
import type { Project } from "./project";
import { drawing } from "./pattern";
import { pdf, pt } from "./patternPdf";
const W = 210 * pt,
  H = 297 * pt,
  M = 20 * pt,
  R = W - M,
  B = H - 69,
  width = R - M;
const gray = grayscale;
async function generate(p: Project, type: Report) {
  const report = buildReport(p, type);
  if (report.empty) throw Error("Add records to this project first.");
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fonts = await Promise.all(
    [normal, bold].map(async (url) =>
      doc.embedFont(await (await fetch(url)).arrayBuffer(), { subset: true }),
    ),
  );
  const [regular, strong] = fonts;
  doc.setTitle(report.title);
  doc.setAuthor(p.author);
  doc.setCreationDate(new Date(p.createdAt));
  doc.setModificationDate(new Date(p.updatedAt));
  const chars = new Set(regular.getCharacterSet());
  function clean(s: string) {
    return Array.from(s.normalize("NFC").replace(/\s/g, " "), (c) =>
      chars.has(c.codePointAt(0)!)
        ? c
        : "[U+" + c.codePointAt(0)!.toString(16).toUpperCase() + "]",
    ).join("");
  }
  let page: PDFPage,
    y = 0,
    tableNo = 0,
    figureNo = 0;
  function write(s: string, x: number, top: number, size = 11, font = regular) {
    page.drawText(clean(s), {
      x,
      y: H - top - size,
      size,
      font,
      color: gray(0),
    });
  }
  function line(
    x: number,
    t: number,
    X: number,
    T: number,
    weight = 0.5,
    tone = 0,
  ) {
    page.drawLine({
      start: { x, y: H - t },
      end: { x: X, y: H - T },
      thickness: weight,
      color: gray(tone),
    });
  }
  function wrap(s: string, limit: number, size = 11, font: PDFFont = regular) {
    const lines: string[] = [];
    for (const para of s.split(/\r?\n/)) {
      let row = "",
        used = 0;
      for (const word of clean(para).split(/\s+/)) {
        const w = font.widthOfTextAtSize(word, size),
          space = font.widthOfTextAtSize(" ", size);
        if (row && used + space + w > limit) {
          lines.push(row);
          row = "";
          used = 0;
        }
        if (row) {
          row += " ";
          used += space;
        }
        if (w <= limit) {
          row += word;
          used += w;
          continue;
        }
        for (const c of word) {
          const n = font.widthOfTextAtSize(c, size);
          if (used + n > limit) {
            lines.push(row);
            row = "";
            used = 0;
          }
          row += c;
          used += n;
        }
      }
      lines.push(row);
    }
    return lines;
  }
  function add() {
    if (doc.getPageCount() >= 500)
      throw Error("Report exceeds 500 pages. Export smaller sections.");
    page = doc.addPage([W, H]);
    write("TARSR    /    RECOVERY ENGINEERING", M, 31, 10, strong);
    write(type.toUpperCase() + "   /   R" + p.revision, R - 130, 31, 10);
    line(M, 49, R, 49);
    y = 62;
  }
  function need(n: number) {
    if (y + n > B) add();
  }
  function paragraph(s: string, size = 11, font = regular) {
    for (const row of wrap(s, width - 3, size, font)) {
      need(size + 5);
      write(row, M, y, size, font);
      y += size + 5;
    }
    y += 6;
  }
  add();
  paragraph(report.title, 16, strong);
  paragraph(p.name, 14);
  for (const [index, section] of report.sections.entries()) {
    need(185);
    paragraph(index + 1 + ". " + section.name, 14, strong);
    for (const block of section.blocks) {
      if (block.kind === "text") {
        paragraph(block.text);
        continue;
      }
      if (block.kind === "figure") {
        const cap = "Figure " + ++figureNo + ". " + block.title;
        need(190 + wrap(cap, width - 3).length * 16);
        const rows = block.points;
        const xs = rows.map((r) => r.t),
          ys = rows.flatMap((r) => (r.y === null ? [] : [r.y]));
        const lo = Math.min(...ys),
          hi = Math.max(...ys),
          t0 = Math.min(...xs),
          t1 = Math.max(...xs);
        const x0 = M + 91,
          x1 = R - 58,
          top = y + 6;
        for (let i = 0; i <= 4; i++) {
          const yy = top + 32 * i;
          line(x0, yy, x1, yy, 0.5, 0.7);
          if (lo !== hi || i === 2)
            write(
              String(Number((hi - ((hi - lo) * i) / 4).toPrecision(5))),
              M,
              yy - 6,
            );
        }
        write(String(Number(t0.toPrecision(5))), x0 - 10, top + 133);
        if (t1 !== t0)
          write(String(Number(t1.toPrecision(5))), x1 - 22, top + 133);
        let prior: number[] | undefined;
        for (const r of rows) {
          if (r.y === null) {
            prior = undefined;
            continue;
          }
          const x = x0 + (x1 - x0) * (t1 === t0 ? 0.5 : (r.t - t0) / (t1 - t0)),
            Y = top + 128 * (hi === lo ? 0.5 : (hi - r.y) / (hi - lo));
          if (prior) line(prior[0], prior[1], x, Y, 1);
          else line(x - 0.8, Y, x + 0.8, Y, 2);
          prior = [x, Y];
        }
        y += 162;
        paragraph(cap);
        continue;
      }
      const n = block.heads.length,
        cell = width / n,
        caption = "Table " + ++tableNo + ". " + block.title;
      const header = (continued = false) => {
        const title = caption + (continued ? " (continued)" : "");
        need(80 + wrap(title, width - 3, 11, strong).length * 16);
        paragraph(title, 11, strong);
        const labels = block.heads.map((s) => wrap(s, cell - 12, 11, strong));
        const height = Math.max(...labels.map((a) => a.length)) * 14 + 10;
        page.drawRectangle({
          x: M,
          y: H - y - height,
          width,
          height,
          color: gray(0.9),
        });
        for (const [i, col] of labels.entries())
          for (const [j, s] of col.entries())
            write(s, M + i * cell + 5, y + 4 + 14 * j, 11, strong);
        y += height;
        line(M, y, R, y);
      };
      header();
      for (const row of block.rows) {
        const cols = row.map((s) => wrap(s, cell - 12));
        const length = Math.max(...cols.map((c) => c.length));
        if (y + Math.min(length, 12) * 14 + 10 > B) {
          add();
          header(true);
        }
        for (let start = 0; start < length;) {
          const count = Math.min(length - start, Math.floor((B - y - 10) / 14));
          if (count <= 0) {
            add();
            header(true);
            continue;
          }
          for (const [i, col] of cols.entries())
            for (const [j, s] of col.slice(start, start + count).entries())
              write(s, M + i * cell + 5, y + 4 + 14 * j);
          y += count * 14 + 10;
          line(M, y, R, y, 0.45, 0.55);
          start += count;
        }
      }
      y += 16;
    }
  }
  const pages = doc.getPages();
  pages.forEach((sheet, i) => {
    page = sheet;
    line(M, B + 11, R, B + 11);
    write(
      wrap(p.identifier, 320, 10)[0] + "    /    " + p.updatedAt.slice(0, 10),
      M,
      B + 18,
      10,
    );
    write("Page " + (i + 1) + " of " + pages.length, R - 82, B + 18, 10);
  });
  if (type === "manufacturing" && p.pattern) {
    const s = p.pattern;
    for (const [active, panel] of s.panels.entries()) {
      const source = await PDFDocument.load(
        await pdf(
          {
            ...s,
            active,
            overview: true,
            marks: true,
            calibration: true,
            numbers: true,
          },
          drawing(panel, s.visible),
        ),
      );
      for (const sheet of await doc.copyPages(source, source.getPageIndices()))
        doc.addPage(sheet);
    }
  }
  return doc.save();
}
self.onmessage = async ({
  data,
}: MessageEvent<{ project: Project; type: Report }>) => {
  try {
    const bytes = await generate(data.project, data.type);
    self.postMessage({ bytes });
  } catch (e) {
    self.postMessage({ error: (e as Error).message });
  }
};
