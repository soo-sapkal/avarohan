import { assess, type Inputs } from "./models";
import { dimensionCheck, geometryIssue, outline } from "./projection";

export type XYZ = [number, number, number];
const positive = (n?: number) => n !== undefined && Number.isFinite(n) && n > 0;
export const palette = [
  "#fc1e89",
  "#fff7e6",
  "#f9e23e",
  "#232027",
  "#6563df",
  "#118474",
];
export function previewShape(v: Inputs, stale = false) {
  const result = assess({ ...v, name: v.name.trim() || "Draft" });
  const x = result.status === "ok" && !stale ? result.values : undefined;
  const measured = dimensionCheck(v) && !geometryIssue(v) && positive(v.span);
  const span = measured ? v.span : x?.diameter;
  const secondary = measured ? v.width : x?.secondary;
  const definedRatio =
    span && positive(secondary)
      ? secondary! / span
      : !geometryIssue(v) && v.ratio
        ? v.ratio / 100
        : undefined;
  const ratio =
    definedRatio ??
    (v.model === "elliptical"
      ? 0.69
      : v.model === "toroidal"
        ? 0.28
        : v.model === "cruciform"
          ? 1 / 3
          : 1);
  const dual = outline(v.model).secondary;
  const limit = dual ? definedRatio : 1;
  const vent =
    !geometryIssue(v) && positive(v.opening) && limit
      ? v.spill === "percent"
        ? (v.opening! * limit) / 100
        : v.spill === "diameter" && span
          ? v.opening! / span
          : 0
      : 0;
  const opening =
    v.model === "toroidal" ? ratio : vent > 0 && vent < 1 ? vent : 0;
  const gores =
    v.model === "cruciform"
      ? 4
      : Math.min(96, Math.max(2, Math.round(v.gores || 12)));
  const lines = Math.min(128, Math.max(1, Math.round(v.lines || gores)));
  const colors = Array.from(
    { length: gores },
    (_, i) => v.colors?.[i] ?? palette[i % 2],
  );
  const lineLength = positive(v.lineLength) ? v.lineLength : undefined;
  const length = span && lineLength ? (lineLength * 2) / span : undefined;
  const scaled =
    length !== undefined &&
    length > 1 &&
    length < 12 &&
    ratio === 1 &&
    v.model !== "cruciform";
  const drop = scaled ? Math.sqrt(length ** 2 - 1) : 1.48;
  return {
    model: v.model,
    ratio,
    span,
    secondary,
    opening,
    gores,
    lines,
    colors,
    drop,
    lineLength,
    scaled,
    assumed: !!dual && definedRatio === undefined,
    invalid: !!geometryIssue(v) || !!(v.spill && !opening),
    limited: (v.gores ?? 0) > 96 || (v.lines ?? 0) > 128,
  };
}
export type Shape = ReturnType<typeof previewShape>;

// Normalised illustrative surface. The outer deployed span is two scene units.
export function surface(s: Shape, angle: number, t: number): XYZ {
  const { model, opening, ratio } = s;
  const u = Math.cos(angle),
    w = Math.sin(angle);
  const cross = model === "cruciform",
    ring = model === "toroidal";
  const edge = cross
    ? Math.min(
        1 / Math.max(Math.abs(u), Math.abs(w)),
        ratio / Math.max(1e-12, Math.min(Math.abs(u), Math.abs(w))),
      )
    : 1;
  const zScale = model === "elliptical" ? ratio : 1;
  const a = Math.asin(opening);
  const q = a + (Math.PI / 2 - a) * t;
  const radius = ring
    ? opening + (1 - opening) * (1 - Math.cos(t * Math.PI)) * 0.5
    : Math.sin(q);
  const x =
    (u * (opening * (1 - radius) + (radius - opening) * edge)) / (1 - opening);
  const z =
    (w * (opening * (1 - radius) + (radius - opening) * edge * zScale)) /
    (1 - opening);
  const crown = ring
    ? 0.52 * (1 - opening) * Math.sin(Math.PI * t)
    : Math.cos(q) *
      (cross
        ? 0.48
        : model === "flat"
          ? 0.34
          : model === "elliptical"
            ? 0.72
            : 1);
  const billow =
    (1 - Math.cos(s.gores * angle)) *
    0.035 *
    Math.sin(Math.PI * t) ** 2 *
    (1 - opening);
  return [x, crown + billow, z];
}
