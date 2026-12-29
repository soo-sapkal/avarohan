import { z } from "zod";
import { modes } from "./models";
import { flight, numeric } from "./telemetry";
const id = z.uuid(),
  name = z.string().trim().min(1).max(120),
  note = z.string().trim().max(1000),
  link = z.union([id, z.literal("")]);
const base = { id, notes: note };
export const categories = [
  "Fabric",
  "Line",
  "Webbing",
  "Hardware",
  "Other",
] as const;
export const statuses = [
  "Stored",
  "Assigned",
  "Under repair",
  "Retired",
] as const;
export const stages = ["Open", "In progress", "Mitigated", "Closed"] as const;
const assembly = z.strictObject({
  ...base,
  name,
  mode: z.enum(modes),
  mass: z.number().positive().optional(),
  design: note,
});
const component = z.strictObject({
  ...base,
  name,
  assembly: id,
  parent: link,
  relationship: note,
  material: link,
});
const material = z
  .strictObject({
    ...base,
    name,
    category: z.enum(categories),
    revision: z.int().positive(),
    supplier: note,
    source: note,
    property: note,
    value: z.number().optional(),
    unit: note,
    rating: note,
  })
  .refine(
    (m) =>
      (m.value === undefined
        ? !m.property && !m.unit
        : !!m.property && !!m.unit) &&
      (!(m.rating || m.value !== undefined) || !!m.source),
    "Properties need a value and unit. Supply a source for properties and ratings.",
  );
const bom = z.strictObject({
  ...base,
  snapshot: material,
  component: link,
  quantity: z.number().positive(),
  unit: name,
});
const asset = z.strictObject({
  ...base,
  serial: name,
  name,
  component: link,
  location: note,
  status: z.enum(statuses),
  manufactured: z.union([z.iso.date(), z.literal("")]),
  design: note,
  assigned: note,
});
const service = z.strictObject({
  ...base,
  asset: id,
  date: z.iso.date(),
  name,
  repair: note,
});
const score = z.int().positive().optional();
const risk = z
  .strictObject({
    ...base,
    component: id,
    name,
    effect: note,
    cause: note,
    scale: z.union([z.literal(5), z.literal(10)]),
    severity: score,
    occurrence: score,
    detection: score,
    rationale: note,
    mitigation: note,
    owner: note,
    status: z.enum(stages),
  })
  .refine(
    (r) =>
      [r.severity, r.occurrence, r.detection].every(
        (n) => n === undefined || n <= r.scale,
      ),
    "Each score must fit the selected scale.",
  );
export const schemas = {
  assembly,
  component,
  material,
  bom,
  asset,
  service,
  risk,
};
export type Kind = keyof typeof schemas;
export type RecordItem = z.infer<(typeof schemas)[Kind]>;
export type Risk = z.infer<typeof risk>;
export function rpn(r: Risk) {
  return r.severity && r.occurrence && r.detection
    ? r.severity * r.occurrence * r.detection
    : undefined;
}
const group = z.strictObject({
  assembly: z.array(assembly).max(100),
  component: z.array(component).max(500),
  material: z.array(material).max(500),
  bom: z.array(bom).max(1000),
  asset: z.array(asset).max(500),
  service: z.array(service).max(2000),
  risk: z.array(risk).max(500),
  flights: z.array(flight).max(20),
});
export type Operations = z.infer<typeof group>;
export function empty(): Operations {
  return {
    assembly: [],
    component: [],
    material: [],
    bom: [],
    asset: [],
    service: [],
    risk: [],
    flights: [],
  };
}
export const operations = group.superRefine((o, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  for (const list of Object.values(o))
    if (new Set(list.map((r) => r.id)).size !== list.length)
      return fail("Duplicate record ID.");
  if (
    new Set(o.asset.map((a) => a.serial.toLowerCase())).size !== o.asset.length
  )
    return fail("Serial numbers must be unique.");
  const nodes = new Map(o.component.map((c) => [c.id, c]));
  for (const c of o.component) {
    if (!o.assembly.some((a) => a.id === c.assembly))
      return fail("Reassign or remove the components in this assembly first.");
    if (c.material && !o.material.some((m) => m.id === c.material))
      return fail("A component still links to this material.");
    let next = c.parent;
    const seen = new Set([c.id]);
    while (next) {
      const parent = nodes.get(next);
      if (!parent || parent.assembly !== c.assembly)
        return fail("Parent components must exist in the same assembly.");
      if (seen.has(next)) return fail("The connection would create a cycle.");
      seen.add(next);
      next = parent.parent;
    }
  }
  for (const r of [...o.risk, ...o.asset, ...o.bom])
    if (r.component && !nodes.has(r.component))
      return fail("Reassign the linked inventory, BOM or FMEA records first.");
  for (const s of o.service)
    if (!o.asset.some((a) => a.id === s.asset))
      return fail(
        "This asset has service records. Preserve or remove them first.",
      );
});
export function downloadFile(file: string, body: string, mime = "text/csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([body], { type: mime + ";charset=utf-8" }),
  );
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function tableCSV(rows: unknown[][]) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value ?? "");
          return (
            '"' +
            (typeof value === "string" &&
            numeric(value) === null &&
            /^\s*[=+@-]/.test(text)
              ? "'"
              : "") +
            text.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
