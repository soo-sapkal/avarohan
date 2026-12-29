import {
  supported,
  projectionSolver,
  geometryIssue,
  project,
  dimensionCheck,
  checking,
  type Values,
} from "./projection";
import { solver } from "./descent";
export const modes = [
  "Single",
  "Dual",
  "Independent payload",
  "Multiple parachutes",
  "Cluster",
  "Multistage",
  "Custom",
] as const;
import { z } from "zod";
export const catalogue = {
  hemispherical: ["Hemispherical", "Dome with a hemispherical profile"],
  flat: ["Flat circular", "Circular fabric laid out flat"],
  cruciform: ["Cruciform", "Four arms extending from a central square"],
  toroidal: ["Toroidal", "Ring-shaped canopy with a central opening"],
  ringSlot: ["Ring-slot", "Concentric bands separated by slots"],
  elliptical: ["Elliptical", "Dome with an elliptical profile"],
  conical: ["Conical", "Tapered canopy with a conical profile"],
  parafoil: ["Parafoil", "Wing with a series of inflatable cells"],
  ribbon: ["Ribbon", "Spaced strips joined by supporting tapes"],
} as const;
export type Model = keyof typeof catalogue;
export const models = Object.keys(catalogue) as Model[];
export const areas = [
  "Projected area",
  "Nominal area",
  "Fabric surface area",
] as const;
export const assemblies = ["Rocket", "Payload"] as const;
export const fields = {
  mass: "Recovery mass (kg)",
  target: "Target descent (m/s)",
  density: "Air density (kg/m³)",
  cd: "Drag coefficient (Cd)",
};
export function modelRecord(id: Model) {
  const available = supported(id);
  return {
    id,
    name: catalogue[id][0],
    description: catalogue[id][1],
    catalogueVersion: 1,
    modelVersion: available ? projectionSolver : null,
    preview: true,
    cutting: id === "flat" ? "Manual flat disk only" : "External outline only",
    status: available ? ("available" as const) : ("unsupported" as const),
    inputs: fields,
    outputs: available
      ? [
          "Projected area (m²)",
          "Projected dimensions (m)",
          "Terminal speed (m/s)",
        ]
      : [],
    limitation: available
      ? "Single, fully inflated documented projection under steady vertical descent."
      : "No reviewed solver is available. Sizing, descent estimates and manufacturing geometry are unavailable.",
  };
}
const inputFields = z.strictObject({
  referenceId: z.uuid().optional(),
  referenceRevision: z.int().positive().optional(),
  solver: z.enum([solver, projectionSolver]).optional(),
  direction: z.enum(["size", "check"]).optional(),
  known: z.enum(["area", "dimensions"]).optional(),
  projected: z.number().positive().optional(),
  span: z.number().positive().optional(),
  width: z.number().positive().optional(),
  ratio: z.number().positive().optional(),
  spill: z.enum(["diameter", "percent"]).optional(),
  opening: z.number().positive().optional(),
  confirmed: z.boolean().optional(),
  gores: z.int().min(2).optional(),
  colors: z
    .record(
      z.string().regex(/^(?:[0-9]|[1-8][0-9]|9[0-5])$/),
      z.string().regex(/^#[0-9a-fA-F]{6}$/),
    )
    .optional(),
  lines: z.int().positive().optional(),
  lineLength: z.number().positive().optional(),
  seam: z.number().nonnegative().optional(),
  hem: z.number().nonnegative().optional(),
  reinforcement: z.string().max(250).optional(),
  candidate: z.number().positive().optional(),
  name: z.string().trim().min(1).max(80),
  model: z.enum(models),
  assembly: z.enum(assemblies),
  mass: z.number().positive().optional(),
  target: z.number().positive().optional(),
  density: z.number().positive().optional(),
  mode: z.enum(modes).optional(),
  group: z.string().max(80).optional(),
  role: z.string().max(80).optional(),
  count: z.int().positive().optional(),
  gsm: z.number().positive().optional(),
  cut: z.number().positive().optional(),
  extras: z.number().nonnegative().optional(),
  fabricSource: z.string().max(1200).optional(),
  material: z.string().max(120),
  notes: z.string().max(800),
  cd: z.number().positive().optional(),
  area: z.enum(areas).optional(),
  source: z.string().max(400),
});
export type Inputs = z.infer<typeof inputFields>;
export const inputs = inputFields
  .refine(
    (d) => !geometryIssue(d) && !!d.spill === (d.opening !== undefined),
    "Check opening and outline dimensions.",
  )
  .refine(
    (d) =>
      d.solver !== solver ||
      (!d.direction && !d.spill && d.ratio === undefined),
    "Legacy model cannot use new geometry.",
  )
  .refine(
    (d) =>
      checking(d)
        ? d.target === undefined &&
          d.candidate === undefined &&
          (dimensionCheck(d)
            ? d.projected === undefined && d.ratio === undefined
            : d.span === undefined && d.width === undefined)
        : d.known === undefined &&
          d.projected === undefined &&
          d.span === undefined &&
          d.width === undefined,
    "Conflicting size and check fields.",
  )
  .refine(
    (d) => d.cd === undefined || Boolean(d.area && d.source.trim()),
    "A custom coefficient requires an area convention and source.",
  );

export function needsConfirmation(d: Inputs) {
  return !!d.spill || (d.model !== "flat" && d.model !== "hemispherical");
}
export function assess(d: Inputs) {
  const model = modelRecord(d.model);
  if (
    model.status === "unsupported" ||
    (d.solver === solver && d.model !== "hemispherical" && d.model !== "flat")
  )
    return {
      status: "unsupported" as const,
      reason: "No supported analysis for this shape and model.",
      outputs: [],
    };
  if (!d.solver)
    return {
      status: "unsupported" as const,
      reason: "Select steady descent to estimate a single canopy.",
      outputs: [],
    };
  const invalid = (reason: string) => ({ status: "invalid" as const, reason });
  if (d.mode !== "Single" || d.count !== 1)
    return invalid("Choose Single and set identical canopies to 1.");
  const issue = geometryIssue(d);
  if (issue) return invalid(issue);
  if (d.spill && !d.opening)
    return invalid("Enter a spill-hole measurement or select None.");
  if (d.area !== "Projected area")
    return invalid("Use a coefficient based on projected area.");
  const missing = Object.entries(fields)
    .filter(
      ([key]) =>
        !(checking(d) && key === "target") &&
        d[key as keyof typeof fields] === undefined,
    )
    .map(([, label]) => label);
  if (missing.length) return invalid("Missing " + missing.join(", "));
  if (!d.source.trim())
    return invalid("Enter the coefficient source and applicability.");
  if (!inputs.safeParse(d).success)
    return invalid("Check positive measurements, counts and reference.");
  const solved = project(d);
  if (typeof solved === "string") return invalid(solved);
  if (needsConfirmation(d) && !d.confirmed)
    return invalid(
      "Confirm that the coefficient source covers this projection and any opening.",
    );
  const values: Values = solved;
  return { status: "ok" as const, version: d.solver, values };
}
