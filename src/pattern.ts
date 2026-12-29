import { z } from "zod";
export const sheets = {
  A0: [841, 1189],
  A1: [594, 841],
  A2: [420, 594],
  A3: [297, 420],
  A4: [210, 297],
  A5: [148, 210],
  Letter: [215.9, 279.4],
  Custom: [210, 297],
} as const;
export const layers = [
  "Source",
  "Cut",
  "Stitch",
  "Centerline",
  "Panel ID",
  "Grain",
  "Annotations",
] as const;
export type Layer = (typeof layers)[number];
const length = z.number().min(0).max(10000);
const point = z.tuple([length, length]);
export type Point = z.infer<typeof point>;
const label = z
  .string()
  .regex(/^[ -~]{1,48}$/)
  .refine((s) => !!s.trim());
const panel = z.strictObject({
  name: label,
  revision: label,
  kind: z.enum(["Practice", "Flat circular", "Imported"]),
  source: z.string().max(200),
  width: length.min(50),
  height: length.min(50),
  seam: length.max(100),
  opening: length.optional(),
  quantity: z.int().min(1).max(500).optional(),
  roll: z.number().positive().max(100000).optional(),
  points: z.array(point).max(1500),
  notes: z.array(z.strictObject({ text: label, x: length, y: length })).max(30),
});
export type Panel = z.infer<typeof panel>;
export const spec = z
  .strictObject({
    version: z.literal(1),
    format: z.enum(["Tiled PDF", "Full-size PDF", "SVG", "DXF", "CSV"]),
    panels: z.array(panel).min(1).max(24),
    active: z.int().nonnegative(),
    visible: z.array(z.enum(layers)).max(7),
    paper: z.enum(Object.keys(sheets) as (keyof typeof sheets)[]),
    wide: z.boolean(),
    width: length,
    height: length,
    margin: length,
    overlap: length,
    overview: z.boolean(),
    marks: z.boolean(),
    numbers: z.boolean(),
    calibration: z.boolean(),
    file: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
    design: z.string().max(100),
  })
  .refine(
    (s) =>
      s.active < s.panels.length &&
      s.panels.every(
        (p) =>
          !p.opening || (p.kind === "Flat circular" && p.opening < p.width),
      ) &&
      s.panels.every(
        (p) =>
          p.kind !== "Imported" ||
          (p.points.length >= 3 &&
            p.points.every(([x, y]) => x <= p.width && y <= p.height)),
      ),
  );
export type Pattern = z.infer<typeof spec>;
export function practice(): Panel {
  return {
    name: "P-01",
    revision: "1",
    kind: "Practice",
    source: "Synthetic training panel",
    width: 240,
    height: 440,
    seam: 10,
    points: [],
    notes: [],
  };
}
export function initial(): Pattern {
  return {
    version: 1,
    format: "Tiled PDF",
    panels: [practice()],
    active: 0,
    visible: layers.slice(),
    paper: "A4",
    wide: false,
    width: 210,
    height: 297,
    margin: 10,
    overlap: 12,
    overview: true,
    marks: true,
    numbers: true,
    calibration: true,
    file: "pattern",
    design: "",
  };
}
export type Mark = {
  layer: Layer;
  points: Point[];
  radius?: number;
  text?: string;
  closed?: boolean;
};
export function drawing(p: Panel, visible: readonly Layer[]) {
  const imported = p.kind === "Imported",
    circle = p.kind === "Flat circular";
  const a = imported ? 0 : p.seam,
    w = p.width,
    h = circle ? w : p.height;
  const W = w + 2 * a,
    H = h + 2 * a,
    c = W / 2;
  const marks: Mark[] = [];
  function line(layer: Layer, points: Point[], closed = false) {
    marks.push({ layer, points, closed });
  }
  function outline(layer: Layer, d: number) {
    if (circle) {
      marks.push({ layer, points: [[c, c]], radius: w / 2 + d });
      return;
    }
    const k = (w * 0.28) / h,
      offset = d * Math.hypot(1, k);
    const top = a + w * 0.28 + k * d - offset,
      bottom = a - k * d - offset;
    line(
      layer,
      [
        [top, a - d],
        [W - top, a - d],
        [W - bottom, H - a + d],
        [bottom, H - a + d],
      ],
      true,
    );
  }
  if (imported) line("Source", p.points, true);
  else {
    outline("Stitch", 0);
    outline("Cut", a);
    if (circle && p.opening)
      marks.push({ layer: "Cut", points: [[c, c]], radius: p.opening / 2 });
  }
  line("Centerline", [
    [c, 0],
    [c, H],
  ]);
  const x = c + W * 0.105,
    y = H * 0.47,
    b = Math.min(5, W * 0.05);
  line("Grain", [
    [x, y + H * 0.18],
    [x, y],
    [x - b, y + 2 * b],
    [x, y],
    [x + b, y + 2 * b],
  ]);
  marks.push({
    layer: "Panel ID",
    points: [[c - Math.min(p.name.length * 1.1, W * 0.2), H * 0.38]],
    text: p.name,
  });
  for (const n of p.notes)
    marks.push({ layer: "Annotations", points: [[n.x, n.y]], text: n.text });
  // Include the miter extension of the practice panel and a 2 mm stroke guard.
  const left =
    circle || imported
      ? 0
      : a * ((w * 0.28) / h + Math.hypot(1, (w * 0.28) / h) - 1);
  const width = W + 2 * left + 4,
    height = H + 4;
  for (const m of marks.filter((m) => visible.includes(m.layer))) {
    m.points = m.points.map(([x, y]) => [x + left + 2, y + 2] as Point);
    for (const pt of m.points) {
      if (
        m.text &&
        (pt[0] + 2.2 * m.text.length > width || pt[1] < 4 || pt[1] > height - 1)
      )
        throw Error("Label outside drawing. Shorten or move it.");
    }
  }
  return {
    width,
    height,
    marks: marks.filter((m) => visible.includes(m.layer)),
    offset: left + 2,
  };
}
export type Drawing = ReturnType<typeof drawing>;
export function plan(s: Pattern, d: Drawing, full = false) {
  const [u, v] = s.paper === "Custom" ? [s.width, s.height] : sheets[s.paper];
  const m = s.margin,
    o = full ? 0 : s.overlap;
  const width = full
    ? Math.max(d.width, 120) + 2 * m
    : s.wide
      ? Math.max(u, v)
      : Math.min(u, v);
  const height = full
    ? d.height + 2 * m + 14
    : s.wide
      ? Math.min(u, v)
      : Math.max(u, v);
  const w = width - 2 * m,
    h = height - 2 * m - 14;
  if (width > 5000 || height > 5000 || w < 120 || h < 70 || m < 0)
    throw Error(
      "Use paper up to 5000 mm with at least 120 × 70 mm printable plus a 14 mm footer.",
    );
  if (o < 0 || o >= Math.min(w, h))
    throw Error("Overlap must be smaller than both printable dimensions.");
  const count = (size: number, span: number) =>
    Math.max(1, 1 + Math.ceil((size - span - 1e-8) / (span - o)));
  const cols = full ? 1 : count(d.width, w),
    rows = full ? 1 : count(d.height, h);
  if (cols * rows > 200)
    throw Error("More than 200 tiles. Increase paper size or reduce overlap.");
  const tiles = Array.from({ length: cols * rows }, (_, i) => ({
    x: (i % cols) * (w - o),
    y: Math.floor(i / cols) * (h - o),
    id: "R" + (Math.floor(i / cols) + 1) + "C" + ((i % cols) + 1),
  }));
  return {
    width,
    height,
    w,
    h,
    m,
    o,
    rows,
    cols,
    tiles,
    overview: s.overview && !full,
    pages: tiles.length + Number(s.overview && !full),
  };
}
export function readSvg(raw: string, source: string): Panel[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(raw))
    throw Error("SVG declarations are unsupported.");
  const root = new DOMParser().parseFromString(
    raw,
    "image/svg+xml",
  ).documentElement;
  const dim = (k: string) =>
    Number(root.getAttribute(k)?.match(/^([0-9.]+)mm$/)?.[1]);
  const width = dim("width"),
    height = dim("height"),
    box = root.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number);
  if (
    root.localName !== "svg" ||
    !width ||
    !height ||
    !box ||
    box.length !== 4 ||
    box[0] !== 0 ||
    box[1] !== 0 ||
    box[2] !== width ||
    box[3] !== height ||
    root.hasAttribute("transform") ||
    root.hasAttribute("style") ||
    !root.children.length
  )
    throw Error(
      'Use mm dimensions with matching viewBox="0 0 width height" and direct polygons.',
    );
  return Array.from(root.children, (el, i) => {
    if (
      el.localName !== "polygon" ||
      Array.from(el.attributes).some(
        (a) =>
          !["points", "id", "fill", "stroke", "stroke-width"].includes(a.name),
      )
    )
      throw Error("Only direct, untransformed polygon elements are supported.");
    const nums =
      el
        .getAttribute("points")
        ?.trim()
        .split(/[\s,]+/)
        .map(Number) ?? [];
    if (nums.length < 6 || nums.length % 2 || nums.length > 3000)
      throw Error("Use 3–1500 points per polygon.");
    const points: Point[] = [];
    for (let j = 0; j < nums.length; j += 2)
      points.push([nums[j], nums[j + 1]]);
    return {
      ...practice(),
      name: el.id || "Panel-" + (i + 1),
      kind: "Imported",
      width,
      height,
      seam: 0,
      source,
      points,
    };
  });
}
