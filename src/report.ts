import { checking, designRows, outline, basis } from "./projection";
import { type Project, stale, unit, measures } from "./project";
import { empty, rpn } from "./operations";
import { assess, modelRecord } from "./models";
import { estimate } from "./fabric";
import { reduceSeries, samples, type Sample } from "./telemetry";
import { drawing, plan } from "./pattern";
export const reports = {
  recovery: "Recovery design report",
  parachute: "Parachute design report",
  manufacturing: "Manufacturing drawing package",
  bom: "Bill of materials",
  fmea: "Failure modes and effects analysis",
  flight: "Post-flight analysis",
  assets: "Asset lifecycle summary",
  pdr: "Preliminary design review",
  cdr: "Critical design review",
  frr: "Flight readiness review",
};
export type Report = keyof typeof reports;
type Cell = string | number | undefined;
export type Block =
  | { kind: "table"; title: string; heads: string[]; rows: string[][] }
  | { kind: "figure"; title: string; points: Sample[] }
  | { kind: "text"; text: string };
export type Section = { name: string; blocks: Block[] };
const groups: Record<Report, string[]> = {
  recovery: ["rocket", "assembly", "design", "risk"],
  parachute: ["design"],
  manufacturing: ["panels"],
  bom: ["bom"],
  fmea: ["risk"],
  flight: ["flight"],
  assets: ["assets"],
  pdr: ["rocket", "assembly", "risk"],
  cdr: ["assembly", "design", "bom", "risk"],
  frr: ["assembly", "assets", "risk"],
};
const value = (v: Cell) => (v === undefined || v === "" ? "—" : String(v));
const round = (n: number) => Number(n.toPrecision(5));
export function buildReport(p: Project, type: Report) {
  const o = p.operations ?? empty(),
    sections: Section[] = [],
    warnings: string[] = [];
  const comp = (id: string) => {
    const c = o.component.find((x) => x.id === id);
    return c
      ? [o.assembly.find((a) => a.id === c.assembly)?.name, c.name].join(" / ")
      : "";
  };
  function section(name: string) {
    const blocks: Block[] = [];
    sections.push({ name, blocks });
    return blocks;
  }
  function text(s: Block[], text: string) {
    s.push({ kind: "text", text });
  }
  function table(s: Block[], title: string, heads: string[], rows: Cell[][]) {
    if (!rows.length) {
      text(s, "No records for " + title.toLowerCase() + ".");
      return;
    }
    s.push({
      kind: "table",
      title,
      heads,
      rows: rows.map((row) => row.map(value)),
    });
  }
  const info = section("Document control");
  table(
    info,
    "Revision record",
    ["Project ID", "Revision", "Author", "Updated (UTC)"],
    [[p.identifier, p.revision, p.author, p.updatedAt.slice(0, 10)]],
  );
  if (p.sample) warnings.push("Sample project. Illustrative records only.");
  if (p.notes) text(info, p.notes);
  if (["pdr", "cdr", "frr"].includes(type))
    text(
      info,
      "Review extract from saved records. No approval or readiness determination is made.",
    );
  for (const part of groups[type]) {
    const start = sections.length;
    if (part === "rocket") {
      const r = p.rocketConfigurations[0];
      if (r) {
        const s = section("Rocket configuration · " + r.revision);
        table(
          s,
          "Rocket inputs",
          ["Measurement", "Value", "Unit"],
          measures
            .filter((k) => r.values[k] !== undefined)
            .map((k) => [k, r.values[k], unit(k)]),
        );
        if (r.sections?.length)
          table(
            s,
            "Rocket sections",
            ["Section", "Mass (kg)"],
            r.sections.map((x) => [x.id, x.mass]),
          );
        text(
          s,
          "Source and assumptions · " +
            ([r.origin, r.source].filter(Boolean).join(" · ") || "Unspecified"),
        );
      }
    }
    if (part === "assembly" && o.assembly.length) {
      const s = section("Recovery architecture");
      for (const a of o.assembly) {
        table(
          s,
          a.name,
          ["Configuration", "Mass (kg)", "Design revision", "Notes"],
          [[a.mode, a.mass, a.design, a.notes]],
        );
        table(
          s,
          "Components in " + a.name,
          ["Component", "Parent", "Relationship", "Catalogue item", "Notes"],
          o.component
            .filter((c) => c.assembly === a.id)
            .map((c) => [
              c.name,
              comp(c.parent),
              c.relationship,
              o.material.find((m) => m.id === c.material)?.name,
              c.notes,
            ]),
        );
      }
    }
    if (part === "design")
      for (const d of p.designs) {
        const v = d.inputs,
          s = section(d.inputs.name + " · R" + d.revision),
          result = assess(v),
          old = stale(d, p.rocketConfigurations[0]),
          mass = estimate(v);
        text(
          s,
          modelRecord(v.model).name +
            " · " +
            v.assembly +
            " · rocket revision " +
            d.rocket.revision +
            " · " +
            d.updatedAt.slice(0, 10),
        );
        table(
          s,
          "Design inputs",
          ["Parameter", "Recorded value"],
          [
            [
              "Configuration",
              [v.mode, v.group, v.role].filter(Boolean).join(" / "),
            ],
            ["Canopies", v.count],
            ["Recovery mass (kg)", v.mass],
            ["Target descent (m/s)", v.target],
            ["Density (kg/m³)", v.density],
            ["Drag coefficient", v.cd],
            ["Reference area convention", v.area],
            ["Coefficient source", v.source],
            ["Candidate projected area (m²)", v.candidate],
            ...Object.entries(designRows(v)).filter(
              ([, val]) => val !== undefined,
            ),
            ["Fabric", v.material],
            ["Fabric source", v.fabricSource],
            ["Areal density (g/m²)", v.gsm],
            ["Cut area (m²)", v.cut],
            ["Other parts (g)", v.extras],
            ["Assumptions", v.notes],
          ],
        );
        if (old) {
          const w =
            "Stale design " +
            v.name +
            ". Relink the rocket configuration before using results.";
          warnings.push(w);
          text(s, w);
          continue;
        }
        const results: Cell[][] = [];
        if (mass.cloth !== undefined)
          results.push(
            ["Fabric per canopy (g)", round(mass.cloth)],
            [
              "Assembled per canopy (g)",
              mass.total === undefined ? undefined : round(mass.total),
            ],
          );
        if (result.status === "ok") {
          text(
            s,
            result.version +
              " · Steady vertical descent at constant density and drag coefficient. Excludes deployment, lift and interactions. Projected dimensions cannot be used for cutting.",
          );
          text(
            s,
            "Method · NASA Glenn, Velocity During Recovery. NIST standard gravity 9.80665 m/s². User coefficients are unverified.",
          );
          const x = result.values;
          const shape = outline(v.model);
          text(s, basis(v.model));
          results.push([
            checking(v)
              ? "Projected area (m²)"
              : "Required projected area (m²)",
            round(x.area),
          ]);
          if (x.diameter !== undefined)
            results.push([shape.primary + " (m)", round(x.diameter)]);
          if (x.secondary !== undefined)
            results.push([shape.secondary + " (m)", round(x.secondary)]);
          if (x.speed !== undefined)
            results.push([
              checking(v)
                ? "Estimated descent speed (m/s)"
                : "Candidate terminal speed (m/s)",
              round(x.speed),
            ]);
          if (x.hole !== undefined)
            results.push(
              ["Spill-hole diameter (m)", round(x.hole)],
              ["Opening area (m²)", round(x.holeArea!)],
            );
        } else text(s, "Descent estimate unavailable. " + result.reason);
        if (results.length)
          table(
            s,
            "Estimates · up to five significant figures",
            ["Quantity", "Estimate"],
            results,
          );
      }
    if (part === "panels" && p.pattern) {
      const q = p.pattern,
        link = p.designs.find((d) => d.id + "@" + d.revision === q.design);
      if (q.design && (!link || stale(link, p.rocketConfigurations[0])))
        throw Error(
          "Review the stale drawing link in Pattern Studio before exporting.",
        );
      const s = section("Drawing register");
      text(
        s,
        "Print drawing sheets at actual size / 100%. Disable scaling and check the 50 mm calibration bar. Reduced overviews are for assembly only. Practice panels are synthetic.",
      );
      text(
        s,
        "Source · " +
          (link
            ? link.inputs.name + " R" + link.revision
            : "Independent drawing set") +
          " · " +
          q.paper +
          " · margin " +
          q.margin +
          " mm · overlap " +
          q.overlap +
          " mm.",
      );
      let count = 0;
      table(
        s,
        "Drawing sheets including overviews",
        ["Panel", "Revision", "Source", "Canvas (mm)", "Pages"],
        q.panels.map((panel) => {
          const d = drawing(panel, q.visible);
          if (!d.marks.some((m) => m.closed || m.radius))
            throw Error("Enable a contour for every panel in Pattern Studio.");
          const pages = plan({ ...q, overview: true }, d).pages;
          count += pages;
          return [
            panel.name,
            panel.revision,
            panel.source,
            round(d.width) + " × " + round(d.height),
            pages,
          ];
        }),
      );
      if (count > 250)
        throw Error(
          "The drawing package exceeds 250 sheets. Use larger paper or export panels separately.",
        );
    }
    if (part === "bom" && o.bom.length) {
      const s = section("Material requirements");
      table(
        s,
        "Saved catalogue snapshots",
        [
          "Item and revision",
          "Component",
          "Quantity",
          "Specification and source",
        ],
        o.bom.map((b) => {
          const m = b.snapshot;
          return [
            m.name + " R" + m.revision,
            comp(b.component),
            b.quantity + " " + b.unit,
            [
              m.supplier,
              [m.property, m.value, m.unit].join(" ").trim(),
              m.rating,
              m.source,
              b.notes,
            ]
              .filter(Boolean)
              .join(" · "),
          ];
        }),
      );
    }
    if (part === "risk" && o.risk.length) {
      const s = section("Design risks");
      text(
        s,
        "RPN = severity × occurrence × difficulty of detection. Compare scores within each scale only. A dash indicates missing data. Priorities do not establish safety.",
      );
      table(
        s,
        "Risk register",
        [
          "Component / failure",
          "Cause and effect",
          "S / O / D",
          "RPN",
          "Action and owner",
        ],
        o.risk.map((r) => [
          [comp(r.component), r.name].join(" · "),
          "Cause: " + value(r.cause) + "\nEffect: " + value(r.effect),
          [r.severity, r.occurrence, r.detection].map(value).join(" / ") +
            "\nScale 1–" +
            r.scale,
          rpn(r),
          [r.mitigation, r.owner, r.status, r.notes]
            .filter(Boolean)
            .join(" · "),
        ]),
      );
      const reasons = o.risk.filter((r) => r.rationale);
      if (reasons.length)
        table(
          s,
          "Score rationale",
          ["Failure", "Rationale"],
          reasons.map((r) => [r.name, r.rationale]),
        );
    }
    if (part === "assets")
      for (const a of o.asset) {
        const s = section(a.name + " · " + a.serial);
        table(
          s,
          "Asset record",
          ["Field", "Value"],
          [
            ["Component", comp(a.component)],
            ["Manufactured", a.manufactured],
            ["Design revision", a.design],
            ["Assignment", a.assigned],
            ["Location", a.location],
            ["Recorded status", a.status],
            ["Notes", a.notes],
          ],
        );
        table(
          s,
          "Service history",
          ["Date", "Action", "Repair", "Notes"],
          o.service
            .filter((x) => x.asset === a.id)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((x) => [x.date, x.name, x.repair, x.notes]),
        );
      }
    if (part === "flight")
      for (const f of o.flights) {
        const s = section(f.name);
        text(
          s,
          [
            f.source,
            f.file,
            f.rows.length + " rows",
            "Time basis " + f.basis,
            "Offset " + f.offset + " s",
            "Missing values " + f.policy,
          ].join(" · "),
        );
        text(
          s,
          "Statistics use all mapped numeric rows. Figures use aligned seconds and reduced display samples. Source may be simulation or recorded telemetry.",
        );
        for (const c of f.channels) {
          const points = samples(f, c),
            values = points.flatMap((p) => (p.y === null ? [] : [p.y]));
          table(
            s,
            c.name + " (" + c.unit + ")",
            ["Source column", "Minimum", "Maximum", "Missing"],
            [
              [
                f.headers[c.column],
                Math.min(...values),
                Math.max(...values),
                points.length - values.length,
              ],
            ],
          );
          s.push({
            kind: "figure",
            title: c.name + " (" + c.unit + ") against time (s)",
            points: reduceSeries(points),
          });
        }
      }
    if (start === sections.length)
      warnings.push(
        "No " +
          ({
            assembly: "assembly",
            design: "parachute design",
            panels: "drawing",
            flight: "flight dataset",
            assets: "asset",
            risk: "risk",
            bom: "bill of materials",
            rocket: "rocket configuration",
          }[part] ?? part) +
          " records.",
      );
  }
  for (const w of warnings) text(info, w);
  text(
    info,
    "Prepared from saved project data. Estimates require independent engineering review. Typeface: Tinos (Times New Roman fallback).",
  );
  return {
    type,
    title: reports[type],
    sections,
    warnings,
    empty: sections.length === 1,
  };
}
