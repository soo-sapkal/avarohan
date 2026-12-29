import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Download,
  Pencil,
  Trash2,
  X,
  Printer,
  GitBranch,
  Boxes,
  TriangleAlert,
  ClipboardList,
  Package,
} from "lucide-react";
import {
  categories,
  statuses,
  stages,
  schemas,
  rpn,
  tableCSV,
  downloadFile,
  type Kind,
  type Operations,
  type RecordItem,
} from "./operations";
import { modes } from "./models";
import { fabrics } from "./fabric";
import type { Project } from "./project";
const titles = {
  assembly: "assembly",
  component: "component",
  material: "material",
  bom: "BOM line",
  asset: "asset",
  service: "service entry",
  risk: "risk",
};
const pages = {
  "/architecture": ["assembly", "component"],
  "/materials": ["material"],
  "/bom": ["bom"],
  "/inventory": ["asset", "service"],
  "/fmea": ["risk"],
} as const;
type Page = keyof typeof pages;
export const recordPages = Object.keys(pages);
const icons = {
  assembly: GitBranch,
  component: GitBranch,
  material: Boxes,
  bom: ClipboardList,
  asset: Package,
  service: Package,
  risk: TriangleAlert,
};
type Field = [string, string, string?, (readonly string[])?];
const note: Field = ["notes", "Notes", "area"];
const fields: Record<Kind, Field[]> = {
  assembly: [
    ["name", "Assembly name", "required"],
    ["mode", "Configuration", "select", modes],
    ["mass", "Recovery mass (kg)", "number"],
    ["design", "Design revision", "design"],
    note,
  ],
  component: [
    ["name", "Component name", "required"],
    ["assembly", "Assembly", "assembly"],
    ["parent", "Parent component", "parent"],
    ["relationship", "Connection description"],
    ["material", "Catalogue item", "material"],
    note,
  ],
  material: [
    ["name", "Item name", "required"],
    ["category", "Category", "select", categories],
    ["supplier", "Supplier"],
    ["property", "Property"],
    ["value", "Value", "number"],
    ["unit", "Property unit"],
    ["rating", "Documented manufacturer rating"],
    ["source", "Source and specification", "area"],
    note,
  ],
  bom: [
    ["material", "Material or hardware", "snapshot"],
    ["component", "Component", "optional"],
    ["quantity", "Quantity", "positive"],
    ["unit", "Unit", "required"],
    note,
  ],
  asset: [
    ["name", "Asset name", "required"],
    ["serial", "Serial number", "required"],
    ["component", "Component", "optional"],
    ["status", "Status", "select", statuses],
    ["assigned", "Assigned to"],
    ["location", "Location"],
    ["manufactured", "Manufacture date", "date"],
    ["design", "Design revision", "design"],
    note,
  ],
  service: [
    ["asset", "Asset", "asset"],
    ["date", "Service date", "date"],
    ["name", "Service action", "required"],
    ["repair", "Repair details", "area"],
    note,
  ],
  risk: [
    ["component", "Component", "component"],
    ["name", "Failure mode", "required"],
    ["effect", "Effect", "area"],
    ["cause", "Cause", "area"],
    ["scale", "Score range", "select", ["5", "10"]],
    ["severity", "Severity", "score"],
    ["occurrence", "Occurrence", "score"],
    ["detection", "Detectability", "score"],
    ["rationale", "Score rationale", "area"],
    ["mitigation", "Mitigation", "area"],
    ["owner", "Owner"],
    ["status", "Risk status", "select", stages],
    note,
  ],
};
type Props = {
  p: Project;
  o: Operations;
  commit: (o: Operations) => boolean;
  path: string;
};
export function Records({ p, o, commit, path }: Props) {
  const kinds = pages[path as Page];
  const [kind, select] = useState<Kind>(kinds[0]),
    [editing, edit] = useState<RecordItem>(),
    [error, warn] = useState(""),
    [search, query] = useState(""),
    [sort, order] = useState("Latest"),
    [filter, limit] = useState(""),
    [assembly, setAssembly] = useState(""),
    [preset, seed] = useState<number>(),
    [notice, tell] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const data: Record<string, unknown> = editing ?? {};
  const prior = editing && "snapshot" in editing ? editing.snapshot : null;
  const Icon = icons[kind];
  const [session, reset] = useState(0);
  const open = (k: Kind, item?: RecordItem, n?: number) => {
    reset((n) => n + 1);
    select(k);
    edit(item);
    setAssembly(item && "assembly" in item ? item.assembly : "");
    warn("");
    seed(n);
    tell("");
    dialog.current?.showModal();
  };
  function switchKind(k: Kind) {
    select(k);
    limit("");
    query("");
    order("Latest");
  }
  const refs = (type: string) => {
    if (type === "assembly") return o.assembly.map((a) => [a.id, a.name]);
    if (type === "asset")
      return o.asset.map((a) => [a.id, a.serial + " · " + a.name]);
    if (type === "snapshot" || type === "material")
      return o.material.map((m) => [m.id, m.name + " · R" + m.revision]);
    if (type === "design")
      return p.designs.map((d) => {
        const s = d.inputs.name + " · R" + d.revision + " · " + d.id;
        return [s, s];
      });
    return o.component
      .filter(
        (c) =>
          type !== "parent" ||
          (c.id !== editing?.id && c.assembly === assembly),
      )
      .map((c) => [
        c.id,
        (o.assembly.find((a) => a.id === c.assembly)?.name ?? "") +
          " / " +
          c.name,
      ]);
  };
  function describe(item: RecordItem) {
    const obj: Record<string, unknown> = item;
    const row: Record<string, string | number> = {};
    if ("snapshot" in item) {
      row["Item"] = item.snapshot.name;
      row["Catalogue revision"] = item.snapshot.revision;
      row["Source"] = item.snapshot.source;
      row["Catalogue status"] = o.material.some(
        (m) =>
          m.id === item.snapshot.id && m.revision === item.snapshot.revision,
      )
        ? "Current"
        : "Archived";
      row["Supplier"] = item.snapshot.supplier;
      row["Property"] = [
        item.snapshot.property,
        item.snapshot.value,
        item.snapshot.unit,
      ]
        .join(" ")
        .trim();
      row["Rating"] = item.snapshot.rating;
    }
    if ("revision" in item) row.Revision = item.revision;
    for (const [key, label, type = ""] of fields[kind]) {
      if (type === "snapshot") continue;
      const v = obj[key];
      row[label] = [
        "assembly",
        "component",
        "optional",
        "asset",
        "parent",
        "material",
      ].includes(type)
        ? (refs(type === "parent" ? "component" : type).find(
            ([id]) => id === v,
          )?.[1] ?? "")
        : String(v ?? "");
    }
    if ("scale" in item) row.RPN = rpn(item) ?? "Incomplete";
    return row;
  }
  const records: RecordItem[] = o[kind];
  const category = (r: RecordItem) =>
    "category" in r
      ? r.category
      : "status" in r
        ? r.status
        : "mode" in r
          ? r.mode
          : "assembly" in r
            ? o.assembly.find((a) => a.id === r.assembly)?.name
            : "asset" in r
              ? o.asset.find((a) => a.id === r.asset)?.serial
              : "unit" in r
                ? r.unit
                : "";
  const filtered = records
    .filter((r) => !filter || category(r) === filter)
    .map((r) => ({
      r,
      values: describe(r),
      title: "snapshot" in r ? r.snapshot.name : r.name,
    }))
    .filter((x) =>
      Object.values(x.values)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
  if (sort === "Name") filtered.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "RPN")
    filtered.sort(({ r: a }, { r: b }) =>
      "scale" in a && "scale" in b
        ? b.scale - a.scale || (rpn(b) ?? 0) - (rpn(a) ?? 0)
        : 0,
    );
  function apply(next: RecordItem[]) {
    try {
      if (!commit({ ...o, [kind]: next })) return false;
      warn("");
      tell("");
      return true;
    } catch (e) {
      const msg = (e as Error).message;
      if (dialog.current?.open) warn(msg);
      else tell(msg);
      return false;
    }
  }
  function submit(form: HTMLFormElement) {
    const v: Record<string, unknown> = {
      id: editing?.id ?? crypto.randomUUID(),
    };
    const input = new FormData(form);
    for (const [key, , type] of fields[kind]) {
      const value = String(input.get(key) ?? "").trim();
      if (type === "snapshot") {
        v.snapshot =
          value === "keep" ? prior : o.material.find((m) => m.id === value);
        continue;
      }
      v[key] =
        ["number", "score", "positive"].includes(type ?? "") || key === "scale"
          ? value
            ? Number(value)
            : undefined
          : value;
    }
    if (kind === "material") v.revision = Number(data.revision ?? 0) + 1;
    const parsed = schemas[kind].safeParse(v);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      warn([issue.path.join(" "), issue.message].join(" "));
      return;
    }
    if (apply([parsed.data, ...records.filter((r) => r.id !== editing?.id)])) {
      dialog.current?.close();
      limit("");
      query("");
    }
  }
  function renderField([key, label, type = "", options]: Field) {
    const values = options?.map((s) => [s, s]) ?? refs(type);
    const initial = String(data[key] ?? "");
    const required =
      [
        "required",
        "assembly",
        "component",
        "asset",
        "positive",
        "snapshot",
      ].includes(type) || key === "date";
    const presetValues: Record<string, string> =
      preset === undefined
        ? {}
        : {
            name: fabrics[preset][0] + " " + fabrics[preset][1] + " gsm",
            source: fabrics[preset][2],
            property: "Areal density",
            unit: "g/m²",
            value: String(fabrics[preset][1]),
          };
    return (
      <label key={key} htmlFor={"record-" + key}>
        {label}
        {[
          "select",
          "assembly",
          "component",
          "optional",
          "parent",
          "material",
          "asset",
          "design",
          "snapshot",
        ].includes(type) ? (
          <select
            key={type === "parent" ? assembly : key}
            id={"record-" + key}
            name={key}
            required={required}
            defaultValue={
              type === "snapshot" && prior
                ? "keep"
                : initial || options?.[0] || ""
            }
            onChange={(e) => {
              if (key === "assembly") setAssembly(e.target.value);
            }}
          >
            {!options && (
              <option value="">{required ? "Choose…" : "None"}</option>
            )}
            {type === "snapshot" && prior && (
              <option value="keep">
                Keep {prior.name} R{prior.revision}
              </option>
            )}
            {type === "design" &&
              initial &&
              !values.some(([id]) => id === initial) && (
                <option value={initial}>{initial} (archived)</option>
              )}
            {values.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        ) : type === "area" ? (
          <textarea
            id={"record-" + key}
            name={key}
            maxLength={1000}
            defaultValue={presetValues[key] ?? initial}
          />
        ) : (
          <input
            id={"record-" + key}
            name={key}
            required={required}
            type={
              type === "date"
                ? "date"
                : ["number", "score", "positive"].includes(type)
                  ? "number"
                  : "text"
            }
            min={type === "score" ? 1 : undefined}
            step={type === "score" ? 1 : "any"}
            maxLength={type === "required" ? 120 : 1000}
            defaultValue={presetValues[key] ?? initial}
          />
        )}
      </label>
    );
  }
  function tree(a: string, parent: string): React.ReactNode {
    const children = o.component.filter(
      (c) => c.assembly === a && c.parent === parent,
    );
    return children.length ? (
      <ul>
        {children.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => open("component", c)}>
              {c.name}
            </button>{" "}
            {c.relationship} {o.material.find((m) => m.id === c.material)?.name}
            {tree(a, c.id)}
          </li>
        ))}
      </ul>
    ) : null;
  }
  const missing =
    kind === "component" && !o.assembly.length
      ? "Create an assembly first."
      : kind === "risk" && !o.component.length
        ? "Add a component in recovery architecture first."
        : kind === "service" && !o.asset.length
          ? "Register an asset first."
          : kind === "bom" && !o.material.length
            ? "Add a material or hardware item first."
            : "";
  return (
    <>
      <div className="row opbar">
        <div className="actions">
          {kinds.map((k) => (
            <button
              type="button"
              className={kind === k ? "ink" : ""}
              onClick={() => switchKind(k)}
              key={k}
            >
              {
                {
                  assembly: "Assemblies",
                  component: "Components",
                  material: "Catalogue",
                  asset: "Assets",
                  service: "Service log",
                  risk: "Risk register",
                  bom: "Line items",
                }[k]
              }{" "}
              · {o[k].length}
            </button>
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            disabled={!filtered.length}
            onClick={() =>
              downloadFile(
                kind + ".csv",
                tableCSV([
                  Object.keys(filtered[0].values),
                  ...filtered.map((x) => Object.values(x.values)),
                ]),
              )
            }
          >
            <Download />
            CSV
          </button>
          {kind === "risk" && (
            <button type="button" onClick={() => window.print()}>
              <Printer />
              Print
            </button>
          )}
          <button
            type="button"
            disabled={!!missing}
            className="pink"
            onClick={() => open(kind)}
          >
            <Plus />
            Add {titles[kind]}
          </button>
        </div>
      </div>
      {path === "/architecture" && (
        <div className="map">
          {o.assembly.length ? (
            o.assembly.map((a) => (
              <div key={a.id}>
                <button
                  type="button"
                  className="ink"
                  onClick={() => open("assembly", a)}
                >
                  {a.name}
                </button>
                <p>
                  {a.mode} ·{" "}
                  {a.mass === undefined ? "Mass unspecified" : a.mass + " kg"}
                </p>
                {tree(a.id, "") ?? <p>No components yet</p>}
              </div>
            ))
          ) : (
            <>
              <GitBranch />
              <h2>Start with a recovery assembly</h2>
              <p>Add components and choose their parent to draw connections.</p>
            </>
          )}
        </div>
      )}
      {kind === "material" && (
        <div className="strip">
          <small>Fabric presets</small>
          <p>
            Fabric records with positive areal density in gsm or g/m² appear in
            Parachute design.
          </p>
          <div className="actions">
            {fabrics.map(([n, g], i) => (
              <button
                type="button"
                key={i}
                onClick={() => open("material", undefined, i)}
              >
                {n} · {g} gsm
              </button>
            ))}
          </div>
        </div>
      )}
      {kind === "risk" && (
        <p className="strip">
          Score each factor from 1 to 5 or 1 to 10. Higher scores indicate
          greater severity, more frequent occurrence or harder detection. RPN
          multiplies all three scores. Compare within the same scale only.
          Scores guide prioritization and confer no approval.
        </p>
      )}
      {kind === "bom" && (
        <p className="strip">
          Each line keeps a catalogue snapshot. Edit a line and choose a new
          revision to refresh it.
        </p>
      )}
      {missing && (
        <p className="strip">
          {missing}{" "}
          {kind === "bom" ? (
            <Link to="/materials">Open materials →</Link>
          ) : kind === "risk" ? (
            <Link to="/architecture">Open architecture →</Link>
          ) : (
            <button type="button" onClick={() => switchKind(kinds[0])}>
              Back to {kinds[0] === "asset" ? "assets" : "assemblies"}
            </button>
          )}
        </p>
      )}
      {notice && <p role="alert">{notice}</p>}
      {!!records.length && (
        <div className="actions filters">
          <input
            type="search"
            aria-label="Search records"
            placeholder="Search records…"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
          <select
            aria-label="Filter records"
            value={filter}
            onChange={(e) => limit(e.target.value)}
          >
            <option value="">All records</option>
            {[...new Set(records.map(category))].filter(Boolean).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Sort records"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option>Latest</option>
            <option>Name</option>
            {kind === "risk" && <option>RPN</option>}
          </select>
        </div>
      )}
      {!filtered.length && !missing && path !== "/architecture" && (
        <div className="opempty">
          <Icon />
          <h2>
            {records.length
              ? "No matches"
              : "No " + titles[kind] + " records yet"}
          </h2>
          <p>
            {records.length
              ? "Try a different search or filter."
              : "Add a record to " + p.name + " to get started."}
          </p>
        </div>
      )}
      {filtered.map(({ r, values, title }) => (
        <div className="box opitem" key={r.id}>
          <div className="row">
            <h3>{title}</h3>
            <div className="actions">
              {"scale" in r && <strong>RPN {rpn(r) ?? "—"}</strong>}
              <button
                type="button"
                aria-label={"Edit " + title}
                onClick={() => open(kind, r)}
              >
                <Pencil />
              </button>
              <button
                type="button"
                aria-label={"Delete " + title}
                onClick={() => {
                  if (confirm("Delete " + title + "?"))
                    apply(records.filter((item) => item.id !== r.id));
                }}
              >
                <Trash2 />
              </button>
            </div>
          </div>
          <dl>
            {Object.entries(values)
              .filter(
                ([key, v]) =>
                  v !== "" &&
                  !(
                    (key === "Assembly name" ||
                      key === "Component name" ||
                      key === "Failure mode" ||
                      key === "Asset name" ||
                      key === "Item name" ||
                      key === "Service action" ||
                      key === "Item") &&
                    v === title
                  ),
              )
              .map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
      {kind === "risk" && !!filtered.length && (
        <div className="riskprint">
          <h2>
            {p.name} · FMEA · R{p.revision}
          </h2>
          {filtered.map(({ r, values }) => (
            <table key={r.id}>
              <tbody>
                {Object.entries(values).map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
      <dialog ref={dialog}>
        <form
          key={session}
          onSubmit={(e) => {
            e.preventDefault();
            submit(e.currentTarget);
          }}
        >
          <div className="row">
            <h2>
              {editing ? "Edit" : "Add"} {titles[kind]}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {fields[kind].map(renderField)}
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="pink">
            Save {titles[kind]}
          </button>
        </form>
      </dialog>
    </>
  );
}
