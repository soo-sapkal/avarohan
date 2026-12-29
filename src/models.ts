import { solver, steady } from "./descent";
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
  const round = id === "flat" || id === "hemispherical";
  return {
    id,
    name: catalogue[id][0],
    description: catalogue[id][1],
    catalogueVersion: 1,
    modelVersion: round ? solver : null,
    status: round ? ("available" as const) : ("unsupported" as const),
    inputs: fields,
    outputs: round
      ? [
          "Projected area (m²)",
          "Equivalent diameter (m)",
          "Terminal speed (m/s)",
        ]
      : [],
    limitation: round
      ? "Single, fully inflated circular projection under steady vertical descent."
      : "No reviewed solver is available. Sizing, descent estimates and manufacturing geometry are unavailable.",
  };
}
export const inputs = z
  .strictObject({
    referenceId: z.uuid().optional(),
    referenceRevision: z.int().positive().optional(),
    solver: z.literal(solver).optional(),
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
  })
  .refine(
    (d) => d.cd === undefined || Boolean(d.area && d.source.trim()),
    "A custom coefficient requires an area convention and source.",
  );
export type Inputs = z.infer<typeof inputs>;

export function assess(d: Inputs) {
  const model = modelRecord(d.model);
  if (model.status === "unsupported")
    return {
      status: "unsupported" as const,
      reason: model.limitation,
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
  if (d.area !== "Projected area")
    return invalid("Use a coefficient based on projected area.");
  if (!d.source.trim())
    return invalid("Enter the coefficient source and applicability.");
  const missing = Object.entries(fields)
    .filter(([key]) => d[key as keyof typeof fields] === undefined)
    .map(([, label]) => label);
  if (missing.length) return invalid("Missing " + missing.join(", "));
  if (!inputs.safeParse(d).success)
    return invalid("Check design name, positive measurements and reference.");
  const values = steady(d.mass!, d.density!, d.cd!, d.target!, d.candidate);
  if (!values) return invalid("Inputs exceed the numerical range.");
  return { status: "ok" as const, version: d.solver, values };
}
