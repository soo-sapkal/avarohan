import { operations } from "./operations";
import { spec } from "./pattern";
import { inputs, models, areas } from "./models";
import { z } from "zod";
export const measures = [
  "Length",
  "Rocket mass",
  "Descent rate",
  "Compartment length",
  "Compartment diameter",
  "Diameter",
  "Liftoff mass",
  "Burnout mass",
  "Recovery mass",
  "Expected apogee",
  "Launch elevation",
] as const;
export function unit(key: string) {
  if (key === "Descent rate") return "m/s";
  return key.includes("mass") ? "kg" : "m";
}
export const choices = {
  mass: ["kg", "g"],
  length: ["m", "cm", "mm"],
} as const;
export type Units = {
  mass: (typeof choices.mass)[number];
  length: (typeof choices.length)[number];
};
export const metric: Units = { mass: "kg", length: "m" };
export function displayUnit(key: string, units: Units) {
  if (key.includes("mass")) return units.mass;
  if (
    [
      "Length",
      "Diameter",
      "Compartment length",
      "Compartment diameter",
    ].includes(key)
  )
    return units.length;
  return unit(key);
}
function digits(u: string) {
  return u === "cm" ? 2 : u === "mm" || u === "g" ? 3 : 0;
}
// Shift decimal exponents directly to avoid accumulating binary rounding on unit changes.
export function convert(n: number, from: string, to: string) {
  const [value, power = "0"] = String(n).split("e");
  return Number(value + "e" + (Number(power) + digits(to) - digits(from)));
}
export function toSI(n: number, u: string) {
  return convert(n, u, "SI");
}
const label = z.string().trim().min(1).max(80);
const rocket = z.strictObject({
  revision: label,
  values: z
    .partialRecord(z.enum(measures), z.number())
    .refine((v) =>
      measures.every(
        (k) => v[k] === undefined || k === "Launch elevation" || v[k]! > 0,
      ),
    ),
  origin: z.enum(["Raw data", "OpenRocket", "RocketPy"]).optional(),
  source: z.string().max(4000),
  sections: z
    .array(z.strictObject({ id: label, mass: z.number().positive() }))
    .max(20)
    .refine((a) => new Set(a.map((s) => s.id)).size === a.length)
    .optional(),
});
export type RocketConfig = z.infer<typeof rocket>;
const design = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  updatedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  rocket,
  inputs,
  catalogueVersion: z.literal(1),
});
export type Design = z.infer<typeof design>;
export function stale(d: Design, r?: RocketConfig) {
  return (
    !r ||
    d.rocket.revision !== r.revision ||
    d.rocket.origin !== r.origin ||
    d.rocket.source !== r.source ||
    JSON.stringify(d.rocket.sections ?? []) !==
      JSON.stringify(r.sections ?? []) ||
    measures.some((k) => d.rocket.values[k] !== r.values[k])
  );
}
export const reference = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  model: z.enum(models),
  area: z.enum(areas),
  cd: z.number().positive(),
  source: z.string().trim().min(1).max(400),
});
const project = z.strictObject({
  id: z.uuid(),
  name: label,
  identifier: label,
  author: label,
  revision: z.int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  notes: z.string().max(4000),
  rocketConfigurations: z.array(rocket).max(1),
  sample: z.boolean(),
  references: z
    .array(reference)
    .refine((a) => new Set(a.map((r) => r.id)).size === a.length)
    .optional(),
  operations: operations.optional(),
  pattern: spec.optional(),
  designs: z.array(design).max(24),
});
const envelope = z.strictObject({
  format: z.literal("avarohan-project"),
  schemaVersion: z.literal(2),
  appVersion: label,
  exportedAt: z.iso.datetime(),
  project: project.refine(
    (p) =>
      new Set(p.designs.map((d) => d.id)).size === p.designs.length &&
      (!p.designs.length || p.rocketConfigurations.length === 1),
  ),
});
export type Project = z.infer<typeof project>;
export function create(
  name: string,
  identifier: string,
  author: string,
  sample = false,
): Project {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    identifier,
    author,
    sample,
    designs: [],
    revision: 1,
    createdAt: now,
    updatedAt: now,
    notes: "",
    rocketConfigurations: [],
  };
}
export function encode(p: Project) {
  return JSON.stringify(
    envelope.parse({
      format: "avarohan-project",
      schemaVersion: 2,
      appVersion: "0.5.0",
      exportedAt: new Date().toISOString(),
      project: p,
    }),
    null,
    p.operations?.flights.length ? 0 : 2,
  );
}
export function decode(raw: string) {
  if (new Blob([raw]).size > 2000000) throw Error("File exceeds 2 MB.");
  let data: {
    schemaVersion?: number;
    project?: Record<string, unknown>;
  } | null;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Error("Invalid JSON. Choose a MOR or legacy AVAROHAN backup.");
  }
  if (
    data?.schemaVersion === 1 &&
    data.project &&
    typeof data.project === "object" &&
    !("designs" in data.project)
  ) {
    data.schemaVersion = 2;
    data.project.designs = [];
  }
  if (data?.schemaVersion !== 2)
    throw Error("Unsupported schema. Choose a version 1 or 2 backup.");
  const result = envelope.safeParse(data);
  if (!result.success)
    throw Error("Invalid or unsupported project data. Check the backup.");
  return result.data.project;
}
export function download(p: Project) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([encode(p)], { type: "application/json" }),
  );
  a.download = p.identifier + "-r" + p.revision + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
