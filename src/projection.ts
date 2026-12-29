import { gravity } from "./descent";
import type { Inputs, Model } from "./models";
export const projectionSolver = "steady-projection/1.0";
export const priority = [
  "hemispherical",
  "flat",
  "cruciform",
  "toroidal",
  "elliptical",
] as const;
export const supported = (m: Model) => priority.some((x) => x === m);

const circle = {
  primary: "Projected diameter",
  secondary: "",
  shape: "Circular projection",
  formula: "π D² / 4",
  label: "D = projected diameter",
  ref: "Circle",
};
export function outline(m: Model) {
  switch (m) {
    case "cruciform":
      return {
        primary: "Tip-to-tip span",
        secondary: "Arm width",
        shape: "Equal-arm cross",
        formula: "2 D B − B²",
        label: "D = full span, B = width of each arm",
        ref: "GreekCross",
      };
    case "elliptical":
      return {
        primary: "Major axis",
        secondary: "Minor axis",
        shape: "Elliptical projection",
        formula: "π D B / 4",
        label: "D and B = full major and minor axes",
        ref: "Ellipse",
      };
    case "toroidal":
      return {
        primary: "Outer diameter",
        secondary: "Central opening",
        shape: "Annular projection",
        formula: "π (D² − B²) / 4",
        label: "D and B = outer and inner diameters",
        ref: "Annulus",
      };
    default:
      return circle;
  }
}
export function basis(m: Model) {
  if (m === "toroidal")
    return "Use Cd based on the projected ring, excluding its central opening. This opening is part of the ring geometry.";
  if (m === "cruciform")
    return "Use Cd for the deployed cross of two equal rectangles, counting the central square once.";
  if (m === "elliptical")
    return "Use Cd for a deployed elliptical outline. Axes describe the projection, not the side profile.";
  return "Use Cd based on the full deployed circular projection. Flat fabric diameter cannot be used here.";
}
export const checking = (d: Inputs) => d.direction === "check";
export const dimensionCheck = (d: Inputs) =>
  checking(d) && d.known === "dimensions";
export type Values = {
  area: number;
  required?: number;
  speed?: number;
  diameter?: number;
  secondary?: number;
  hole?: number;
  holeArea?: number;
  holePercent?: number;
  factor: number;
};
const positive = (n: number) => n > 0 && Number.isFinite(n);
export function geometryIssue(d: Inputs) {
  const dual = !!outline(d.model).secondary;
  if (d.spill && (!supported(d.model) || d.model === "toroidal"))
    return "A separate spill hole is unavailable for this shape.";
  if (
    d.spill === "percent" &&
    d.opening !== undefined &&
    !(d.opening > 0 && d.opening < 100)
  )
    return "Use a spill-hole diameter ratio between 0 and 100%, excluding both limits.";
  if (d.spill === "diameter" && d.opening !== undefined && !positive(d.opening))
    return "Enter a positive spill-hole diameter or select None.";
  if (d.width !== undefined && !dual)
    return "A circular projection only needs the diameter.";
  if (
    dual &&
    dimensionCheck(d) &&
    d.span !== undefined &&
    d.width !== undefined &&
    (d.width > d.span || (d.width === d.span && d.model !== "elliptical"))
  )
    return d.model === "elliptical"
      ? "Minor axis cannot exceed major axis."
      : outline(d.model).secondary + " must be smaller than the outer span.";
  if (
    d.ratio !== undefined &&
    (!dual ||
      !(d.ratio > 0 && d.ratio <= 100) ||
      (d.ratio === 100 && d.model !== "elliptical"))
  )
    return "Check the outline ratio. The secondary dimension must fit inside the primary dimension.";
  if (d.spill === "diameter" && d.opening !== undefined) {
    const outlineOnly = solveProjection({ ...d, spill: undefined });
    const limit = dimensionCheck(d)
      ? dual
        ? d.width
        : d.span
      : typeof outlineOnly === "string"
        ? undefined
        : dual
          ? outlineOnly.secondary
          : outlineOnly.diameter;
    if (limit !== undefined && d.opening >= limit)
      return (
        "The spill hole must fit inside the " +
        (outline(d.model).secondary || outline(d.model).primary).toLowerCase() +
        "."
      );
  }
}
export function project(d: Inputs): Values | string {
  const issue = geometryIssue(d);
  if (issue) return issue;
  return solveProjection(d);
}
function solveProjection(d: Inputs): Values | string {
  const { primary, secondary } = outline(d.model);
  const known = dimensionCheck(d);
  const check = checking(d);
  if (check && !known && !d.projected) return "Enter the known projected area.";
  if (known && !d.span) return "Enter " + primary.toLowerCase() + ".";
  if (known && secondary && !d.width)
    return "Enter " + secondary.toLowerCase() + ".";
  const ratio = secondary
    ? known
      ? d.width! / d.span!
      : d.ratio === undefined
        ? undefined
        : d.ratio / 100
    : 1;
  // A = c D². In a cross, subtract the overlap of its two rectangles once.
  const c =
    ratio === undefined
      ? undefined
      : d.model === "cruciform"
        ? ratio * (2 - ratio)
        : d.model === "toroidal"
          ? (Math.PI * (1 - ratio) * (1 + ratio)) / 4
          : (Math.PI * ratio) / 4;
  const factor = (2 * d.mass! * gravity) / (d.density! * d.cd!);
  const area = check
    ? known
      ? c! * d.span! ** 2
      : d.projected!
    : factor / d.target! ** 2;
  const diameter = known
    ? d.span
    : c === undefined
      ? undefined
      : Math.sqrt(area / c);
  const width =
    secondary && diameter !== undefined
      ? known
        ? d.width
        : diameter * ratio!
      : undefined;
  const speed = check
    ? Math.sqrt(factor / area)
    : d.candidate === undefined
      ? undefined
      : Math.sqrt(factor / d.candidate);
  const values: Values = {
    factor,
    area,
    required: check ? undefined : area,
    diameter,
    secondary: width,
    speed,
  };
  if (d.spill) {
    if (!d.opening) return "Enter the spill-hole measurement or select None.";
    const limit = secondary ? width : diameter;
    if (!limit) return "Supply the outline ratio to check the opening.";
    const hole = d.spill === "percent" ? (limit * d.opening) / 100 : d.opening;
    if (hole >= limit)
      return (
        "The spill hole must be smaller than the " +
        (secondary || primary).toLowerCase() +
        "."
      );
    values.hole = hole;
    values.holeArea = (Math.PI * hole ** 2) / 4;
    values.holePercent = (100 * hole) / limit;
  }
  if (
    Object.values(values).some((x) => x !== undefined && !positive(x)) ||
    (c !== undefined && !positive(c))
  )
    return "Inputs exceed the numerical range.";
  return values;
}
export function designRows(
  v: Inputs,
): Record<string, string | number | undefined> {
  const shape = outline(v.model);
  return {
    Calculation: !v.solver ? "Record only" : checking(v) ? "Check" : "Size",
    "Projected outline": supported(v.model) ? shape.shape : undefined,
    "Known area (m²)": v.projected,
    "Known span (m)": v.span,
    "Known secondary dimension (m)": v.width,
    "Secondary / primary (%)": v.ratio,
    "Coefficient applicability": v.confirmed ? "User confirmed" : undefined,
    "Spill hole": v.spill
      ? v.spill === "percent"
        ? v.opening + "% of " + (shape.secondary || shape.primary)
        : v.opening + " m"
      : undefined,
    Gores: v.gores,
    "Suspension lines": v.lines,
    "Line length (m)": v.lineLength,
    "Seam allowance (mm)": v.seam,
    "Hem (mm)": v.hem,
    Reinforcement: v.reinforcement,
  };
}
