import { layers, type Drawing, type Mark, type Panel } from "./pattern";
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const dashed = (m: Mark) =>
  m.layer === "Stitch" || m.layer === "Centerline";
export function svg(d: Drawing, p: Panel) {
  const { width: w, height: h } = d;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><title>${esc(p.kind + " / " + p.name + " / " + p.revision + " / " + p.source)}</title>` +
    layers
      .map(
        (layer) =>
          `<g id="${layer.replace(" ", "-")}" stroke="black" stroke-width="0.3" fill="none">` +
          d.marks
            .filter((m) => m.layer === layer)
            .map((m) => {
              const [x, y] = m.points[0];
              if (m.text)
                return `<text x="${x}" y="${y}" font-family="monospace" font-size="3.5" fill="black" stroke="none">${esc(m.text)}</text>`;
              const dash = dashed(m) ? ' stroke-dasharray="4 2"' : "";
              return m.radius
                ? `<circle cx="${x}" cy="${y}" r="${m.radius}"${dash}/>`
                : `<${m.closed ? "polygon" : "polyline"} points="${m.points.join(" ")}"${dash}/>`;
            })
            .join("") +
          "</g>",
      )
      .join("") +
    "</svg>"
  );
}
export function csv(p: Panel, d: Drawing) {
  const cell = (s: string) =>
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return (
    "panel,revision,kind,source,canvas_width_mm,canvas_height_mm,allowance_mm,layers,quantity,opening_mm,usable_width_mm\r\n" +
    [
      p.name,
      p.revision,
      p.kind,
      p.source,
      String(d.width),
      String(d.height),
      p.kind === "Imported" ? "" : String(p.seam),
      Array.from(new Set(d.marks.map((m) => m.layer))).join("|"),
      String(p.quantity ?? 1),
      String(p.opening ?? 0),
      String(p.roll ?? ""),
    ]
      .map(cell)
      .join(",") +
    "\r\n"
  );
}
export function dxf(d: Drawing) {
  const lines: (string | number)[] = [];
  function emit(...parts: (string | number)[]) {
    lines.push(...parts);
  }
  emit(
    0,
    "SECTION",
    2,
    "HEADER",
    9,
    "$ACADVER",
    1,
    "AC1015",
    9,
    "$INSUNITS",
    70,
    4,
    0,
    "ENDSEC",
    0,
    "SECTION",
    2,
    "ENTITIES",
  );
  for (const m of d.marks) {
    const [x, y] = m.points[0],
      layer = m.layer.replace(" ", "_");
    if (m.text)
      emit(
        0,
        "TEXT",
        8,
        layer,
        10,
        x,
        20,
        d.height - y,
        30,
        0,
        40,
        3.5,
        1,
        m.text,
      );
    else if (m.radius)
      emit(0, "CIRCLE", 8, layer, 10, x, 20, d.height - y, 30, 0, 40, m.radius);
    else
      m.points.forEach(([a, b], i) => {
        const end = m.points[i + 1] ?? (m.closed ? m.points[0] : null);
        if (end)
          emit(
            0,
            "LINE",
            8,
            layer,
            10,
            a,
            20,
            d.height - b,
            30,
            0,
            11,
            end[0],
            21,
            d.height - end[1],
            31,
            0,
          );
      });
  }
  emit(0, "ENDSEC", 0, "EOF");
  return lines.join("\r\n") + "\r\n";
}
