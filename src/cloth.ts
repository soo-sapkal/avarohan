import { drawing, type Panel } from "./pattern";

// Fixed orientation, no nesting. Duplicate the selected cut outline, not the paper guard.
export function cloth(p: Panel) {
  const mark = drawing(p, ["Source", "Cut"]).marks[0];
  const { radius, points } = mark;
  const xs = points.map((pt) => pt[0]),
    ys = points.map((pt) => pt[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const width = radius ? 2 * radius : Math.max(...xs) - left;
  const height = radius ? 2 * radius : Math.max(...ys) - top;
  const twiceArea = points.reduce((total, [x, y], i) => {
    const [a, b] = points[(i + 1) % points.length];
    return total + x * b - y * a;
  }, 0);
  const area = radius
    ? Math.PI * (radius ** 2 - ((p.opening ?? 0) / 2) ** 2)
    : Math.abs(twiceArea) / 2;
  if (!width || !height || !area || area > width * height) return;
  const qty = p.quantity ?? 1;
  const across = p.roll ? Math.min(qty, Math.floor(p.roll / width)) : 0;
  const rows = across ? Math.ceil(qty / across) : 0;
  return {
    width,
    height,
    qty,
    across,
    rows,
    radius,
    points: points.map(([x, y]) => [x - left, y - top].join(",")).join(" "),
    length: rows * height,
    used: (rows * height * (p.roll ?? 0)) / 1e6,
    cut: (qty * area) / 1e6,
  };
}
export const checklist = [
  "Match panel ID, quantity, design revision and drawing source.",
  "Check flat measurements and the opening against the reviewed drawing.",
  "Print at 100% and physically verify the 50 mm bar and tile joins.",
  "Confirm grain, allowance and orientation before marking the fabric.",
  "Check cut outlines separately from stitch lines. Count the pieces.",
  "Review seams, edge finish and reinforcement against the approved plan.",
  "Inspect each attachment and record any discrepancies.",
  "Record actual dimensions and mass. Keep photographs with this revision.",
];
