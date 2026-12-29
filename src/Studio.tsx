import { Results, showNumber } from "./Results";
import { Fabric, estimate } from "./fabric";
import { RocketDetails } from "./RocketDetails";
import {
  checking,
  designRows,
  geometryIssue,
  priority,
  projectionSolver,
  supported,
  basis,
} from "./projection";
import { needsConfirmation } from "./models";
import { Modes, Geometry, BuildNotes } from "./Geometry";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Save,
} from "lucide-react";
import {
  models as catalogueModels,
  modelRecord,
  areas,
  inputs,
  fields,
  assess,
  type Inputs,
  type Model,
} from "./models";
import {
  rocket as rocketSchema,
  convert,
  toSI,
  stale,
  type Project,
  type Design,
  type RocketConfig,
} from "./project";
import { Preview } from "./Preview";
import "./studio.css";
const models: Model[] = [
  ...priority,
  ...catalogueModels.filter((m) => !supported(m)),
];
const blank = (model: Model): Inputs => ({
  name: "",
  mode: "Single",
  count: 1,
  area: "Projected area",
  solver: supported(model) ? projectionSolver : undefined,
  model,
  assembly: "Rocket",
  material: "",
  notes: "",
  source: "",
});
function Compare({ a, b, p }: { a: Design; b: Design; p: Project }) {
  const rows = (d: Design) => {
    const v = d.inputs;
    const r = assess(v),
      old = stale(d, p.rocketConfigurations[0]);
    const values = !old && r.status === "ok" ? r.values : undefined;
    return {
      Revision: d.revision,
      Model: v.solver,
      "Estimate status": old
        ? "Stale"
        : r.status === "ok"
          ? "Estimated"
          : r.reason,
      ...designRows(v),
      "Projected area (m²)": showNumber(values?.area),
      "Diameter or span (m)": showNumber(values?.diameter),
      "Candidate area (m²)": v.candidate,
      "Secondary dimension (m)": showNumber(values?.secondary),
      "Hole diameter (m)": showNumber(values?.hole),
      "Hole area (m²)": showNumber(values?.holeArea),
      "Estimated speed (m/s)": showNumber(values?.speed),
      "Rocket revision":
        d.rocket.revision +
        (stale(d, p.rocketConfigurations[0]) ? " · stale" : ""),
      Assembly: v.assembly,
      Canopy: modelRecord(v.model).name,
      ...Object.fromEntries(
        Object.entries(fields).map(([k, title]) => [
          title,
          v[k as keyof typeof fields],
        ]),
      ),
      "Area convention": v.area,
      Source: v.source,
      Configuration: v.mode,
      "Assembly name": v.group,
      "Stage / role": v.role,
      "Canopy count": v.count,
      Material: v.material,
      "Fabric source": v.fabricSource,
      "Fabric (g/m²)": v.gsm,
      "Cut area (m²)": v.cut,
      "Other parts (g)": v.extras,
      "Cloth (g)": estimate(v).cloth,
      "Assembled (g)": estimate(v).total,
      Assumptions: v.notes,
      Recorded: new Date(d.updatedAt).toLocaleString(),
    };
  };
  const left: Record<string, unknown> = rows(a),
    right: Record<string, unknown> = rows(b);
  return (
    <div className="box comparison">
      <small>Saved designs · estimates to four significant figures</small>
      <table>
        <thead>
          <tr>
            <th>Parameter</th>
            <th>{a.inputs.name}</th>
            <th>{b.inputs.name}</th>
          </tr>
        </thead>
        <tbody>
          {Object.keys(left).map((k) => (
            <tr key={k} className={left[k] !== right[k] ? "diff" : ""}>
              <th>{k}</th>
              {[left, right].map((r, i) => (
                <td key={i}>{String(r[k] ?? "—")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const emptyRocket = (): RocketConfig => ({
  revision: "1",
  values: {},
  source: "",
});
export function Studio({
  p,
  save,
  stored,
  setDraft,
  selected,
  remember,
}: {
  p: Project;
  save: (p: Project) => boolean;
  stored: boolean;
  setDraft: (v: boolean) => void;
  selected?: string;
  remember: (id: string) => void;
}) {
  const first = p.designs.find((d) => d.id === selected) ?? p.designs[0];
  const [id, select] = useState<string | undefined>(first?.id),
    [v, set] = useState(first?.inputs ?? blank("hemispherical")),
    [rocket, configure] = useState(p.rocketConfigurations[0] ?? emptyRocket()),
    [other, compare] = useState(""),
    [notice, notify] = useState(""),
    [dirty, edit] = useState(false);
  const naming = useRef<HTMLDialogElement>(null);
  const current = p.designs.find((d) => d.id === id),
    second = p.designs.find((d) => d.id === other);
  useEffect(() => {
    if (id) remember(id);
  }, [id, remember]);
  useEffect(() => {
    setDraft(dirty);
    if (!dirty) return;
    function unload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function leave(e: MouseEvent) {
      if (
        e.target instanceof Element &&
        e.target.closest("a[href]:not([target]):not(.skip)") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !confirm("Discard unsaved design changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", leave, true);
    return () => {
      setDraft(false);
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty, setDraft]);
  const outdated = current && stale(current, rocket);
  const model = modelRecord(v.model);
  const referenceMissing = v.cd !== undefined && (!v.area || !v.source.trim());

  function patch(change: Partial<Inputs>) {
    const reset =
      "source" in change || "cd" in change || "area" in change
        ? { referenceId: undefined, referenceRevision: undefined }
        : {};
    const reconsider = Object.keys(change).some((k) =>
      [
        "model",
        "known",
        "cd",
        "source",
        "area",
        "opening",
        "spill",
        "ratio",
        "span",
        "width",
        "projected",
        "target",
        "mass",
        "density",
      ].includes(k),
    );
    set({
      ...v,
      ...reset,
      ...(reconsider && v.confirmed ? { confirmed: false } : {}),
      ...change,
    });
    notify("");
    edit(true);
  }
  function choose(m: Model) {
    if (m !== v.model)
      patch({
        model: m,
        solver: supported(m) ? projectionSolver : undefined,
        known: undefined,
        projected: undefined,
        ratio: undefined,
        width: undefined,
        span: undefined,
        spill: undefined,
        opening: undefined,
        gores: undefined,
        colors: undefined,
        confirmed: undefined,
        candidate: undefined,
        source: "",
        area: "Projected area",
        cd: undefined,
      });
  }
  function open(d?: Design, copy = false) {
    if (dirty && !confirm("Discard unsaved design changes?")) return;
    select(copy ? undefined : d?.id);
    set(
      d
        ? copy
          ? { ...d.inputs, name: d.inputs.name.slice(0, 73) + " (copy)" }
          : d.inputs
        : blank(v.model),
    );
    edit(copy);
    notify("");
    compare("");

    configure(p.rocketConfigurations[0] ?? emptyRocket());
  }
  function submit(name: string, projectName: string) {
    const parsed = inputs.safeParse({ ...v, name });
    if (
      !parsed.success ||
      !projectName.trim() ||
      !rocketSchema.safeParse(rocket).success
    ) {
      notify("Check names, measurements and coefficient source.");
      return;
    }
    if (
      outdated &&
      !confirm(
        "Rocket details changed. Confirm the descending mass and target still apply before saving.",
      )
    )
      return;
    if (!current && p.designs.length >= 24) {
      naming.current?.close();
      notify("This project already contains 24 designs.");
      return;
    }
    if (
      current &&
      JSON.stringify(parsed.data) ===
        JSON.stringify(inputs.parse(current.inputs)) &&
      !outdated
    ) {
      naming.current?.close();
      edit(false);
      notify("No changes to save.");
      return;
    }
    const now = new Date().toISOString();
    const next: Design = {
      id: id ?? crypto.randomUUID(),
      revision: (current?.revision ?? 0) + 1,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
      inputs: parsed.data,
      rocket,
      catalogueVersion: 1,
    };
    naming.current?.close();
    if (
      !save({
        ...p,
        name: projectName.trim(),
        rocketConfigurations: [rocket],
        designs: [next, ...p.designs.filter((d) => d.id !== id)],
      })
    )
      return;
    select(next.id);
    set(next.inputs);
    edit(false);
    notify("Design recorded · " + next.inputs.name);
  }
  const [massUnit, setMassUnit] = useState("kg");
  function numeric(k: keyof typeof fields) {
    const bad = v[k] !== undefined && !(v[k]! > 0);
    return (
      <label>
        {k === "mass" ? "Recovery mass (" + massUnit + ")" : fields[k]}
        <input
          type="number"
          step="any"
          placeholder="—"
          value={
            v[k] === undefined
              ? ""
              : k === "mass"
                ? convert(v[k], "SI", massUnit)
                : v[k]
          }
          aria-invalid={bad}
          onChange={(e) =>
            patch({
              [k]:
                e.target.value === ""
                  ? undefined
                  : k === "mass"
                    ? toSI(e.target.valueAsNumber, massUnit)
                    : e.target.valueAsNumber,
            })
          }
        />
        {bad && <span className="bad">Enter a positive number.</span>}
      </label>
    );
  }

  const canSave =
    rocketSchema.safeParse(rocket).success &&
    inputs.safeParse({
      ...v,
      name: current ? v.name : v.name.trim() || "Draft",
    }).success;
  const mass = rocket.values["Rocket mass"],
    rate = rocket.values["Descent rate"];
  const ref = p.references?.filter((r) => r.model === v.model) ?? [];
  const index = models.indexOf(v.model);
  return (
    <div className="studio">
      <div className="tools">
        {p.designs.length > 0 && (
          <>
            <select
              aria-label="Saved design"
              value={id ?? ""}
              onChange={(e) =>
                open(p.designs.find((d) => d.id === e.target.value))
              }
            >
              <option value="">New design</option>
              {p.designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.inputs.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => open()}>
              <Plus />
              New
            </button>
          </>
        )}
        {current && (
          <>
            <button type="button" onClick={() => open(current, true)}>
              <Copy />
              Duplicate
            </button>
            <button
              type="button"
              aria-label="Delete design"
              onClick={() => {
                if (
                  confirm(
                    "Delete " + current.inputs.name + " and discard its edits?",
                  )
                ) {
                  const designs = p.designs.filter((d) => d.id !== id);
                  if (!save({ ...p, designs })) return;
                  configure(p.rocketConfigurations[0] ?? emptyRocket());
                  select(designs[0]?.id);
                  set(designs[0]?.inputs ?? blank(v.model));
                  edit(false);
                  compare("");
                  notify("");
                }
              }}
            >
              <Trash2 />
            </button>
          </>
        )}
        {current && p.designs.length > 1 && (
          <>
            <select
              aria-label="Compare with"
              value={other}
              onChange={(e) => compare(e.target.value)}
            >
              <option value="">Compare with…</option>
              {p.designs
                .filter((d) => d.id !== id)
                .map((d) => (
                  <option value={d.id} key={d.id}>
                    {d.inputs.name}
                  </option>
                ))}
            </select>
          </>
        )}
        <button
          type="button"
          className="pink"
          disabled={!canSave}
          onClick={() =>
            current ? submit(v.name, p.name) : naming.current?.showModal()
          }
        >
          <Save />
          {outdated ? "Review & save" : "Save design"}
        </button>
      </div>
      <div role="status">
        {!canSave
          ? (geometryIssue(v) ??
            (v.spill && !v.opening
              ? "Enter an opening or select None."
              : referenceMissing
                ? "Supply the coefficient source and area convention."
                : "Check the name, positive measurements and whole counts. Use at least two gores."))
          : notice}
      </div>
      <RocketDetails
        rocket={rocket}
        update={(r) => {
          configure(r);
          edit(true);
          notify("");
        }}
      />
      <div className="mor-grid">
        <div className="box inputs">
          <small>
            <i /> Parachute
          </small>
          {current && (
            <label>
              Design name
              <input
                value={v.name}
                maxLength={80}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
          )}
          <label>
            Canopy type
            <select
              value={v.model}
              onChange={(e) => choose(e.target.value as Model)}
            >
              {models.map((m) => (
                <option key={m} value={m}>
                  {modelRecord(m).name}
                </option>
              ))}
            </select>
          </label>
          <Modes v={v} patch={patch} />
          <div className="mass-pair">
            {numeric("mass")}
            <select
              aria-label="Descending mass units"
              value={massUnit}
              onChange={(e) => setMassUnit(e.target.value)}
            >
              <option>kg</option>
              <option>g</option>
            </select>
          </div>
          {current && (v.mode !== "Single" || v.count !== 1) && (
            <p className="hint">
              Imported configuration · {v.mode ?? "unspecified"} · count{" "}
              {v.count ?? "unspecified"}. Estimates require one independent
              canopy. Start a new design to calculate one.
            </p>
          )}
          {mass !== undefined && mass > 0 && (
            <button
              type="button"
              className="text"
              onClick={() => {
                if (
                  confirm(
                    "Use " +
                      mass +
                      " kg as the full descending mass including recovery gear?",
                  )
                )
                  patch({ mass });
              }}
            >
              Use rocket mass · {mass} kg
            </button>
          )}
          {!checking(v) && numeric("target")}
          {!checking(v) && rate !== undefined && rate > 0 && (
            <button
              type="button"
              className="text"
              onClick={() => patch({ target: rate })}
            >
              Use recorded rate · {rate} m/s
            </button>
          )}
          <Geometry v={v} patch={patch} />
          <details>
            <summary>Role and notes</summary>
            <label>
              Parachute role
              <input
                maxLength={80}
                placeholder="Main, drogue or payload"
                value={v.role ?? ""}
                onChange={(e) => patch({ role: e.target.value })}
              />
            </label>
            <label>
              Assumptions
              <textarea
                maxLength={800}
                value={v.notes}
                onChange={(e) => patch({ notes: e.target.value })}
              />
            </label>
          </details>
        </div>
        <div className="plate">
          <div className="row">
            <small>Canopy / 0{index + 1}</small>
            <strong>Illustration</strong>
          </div>
          <Preview v={v} patch={patch} stale={!!outdated} />
          <div className="row">
            <button
              type="button"
              aria-label="Previous canopy"
              onClick={() =>
                choose(models[(index + models.length - 1) % models.length])
              }
            >
              <ChevronLeft />
            </button>
            <h2>{model.name}</h2>
            <button
              type="button"
              aria-label="Next canopy"
              onClick={() => choose(models[(index + 1) % models.length])}
            >
              <ChevronRight />
            </button>
          </div>
          <p>{model.description}</p>
        </div>
        <div className="air box">
          <small>
            <i /> Air and drag
          </small>
          <div className="flow">
            {numeric("density")}
            {numeric("cd")}
          </div>
          {ref.length > 0 && (
            <label>
              Project coefficient
              <select
                value=""
                onChange={(e) => {
                  const r = ref.find((t) => t.id === e.target.value);
                  if (r)
                    patch({
                      cd: r.cd,
                      area: r.area,
                      source: r.source,
                      referenceId: r.id,
                      referenceRevision: r.revision,
                    });
                }}
              >
                <option value="">Copy a reference…</option>
                {ref.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.cd} · {r.source}
                  </option>
                ))}
              </select>
            </label>
          )}
          {v.cd !== undefined && (
            <>
              <div className="flow">
                <label>
                  Area convention
                  <select
                    value={v.area ?? ""}
                    onChange={(e) =>
                      patch({ area: e.target.value as Inputs["area"] })
                    }
                  >
                    <option disabled value="">
                      Choose area
                    </option>
                    {areas.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Coefficient source
                  <input
                    maxLength={400}
                    value={v.source}
                    onChange={(e) => patch({ source: e.target.value })}
                  />
                </label>
              </div>
              {supported(v.model) && <p>{basis(v.model)}</p>}
              {supported(v.model) && needsConfirmation(v) && (
                <label className="attest">
                  <input
                    type="checkbox"
                    checked={!!v.confirmed}
                    onChange={(e) => patch({ confirmed: e.target.checked })}
                  />
                  My Cd source covers this projected outline and its openings.
                </label>
              )}
              {referenceMissing && (
                <p className="bad">
                  Include the reference area, source and conditions.
                </p>
              )}
            </>
          )}
        </div>
        <div className="side">
          <Results
            v={{ ...v, name: v.name.trim() || "Draft" }}
            patch={patch}
            revision={dirty || !current ? "Draft" : "Saved"}
            blocked={
              outdated
                ? "Rocket details changed. Check the descending mass and target, then review and save."
                : ""
            }
          />
          <BuildNotes v={v} patch={patch} />
          <details className="box weight">
            <summary>Estimate fabric weight</summary>
            <Fabric materials={p.operations?.material} v={v} patch={patch} />
          </details>
        </div>
      </div>
      {current && second && <Compare a={current} b={second} p={p} />}
      {!current && (
        <dialog ref={naming}>
          <h2>Save design</h2>
          <form
            key={String(stored) + v.name}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const name = String(data.get("name")).trim();
              submit(
                name,
                stored ? p.name : String(data.get("project")).trim() || name,
              );
            }}
          >
            <label>
              Design name
              <input
                required
                pattern=".*\S.*"
                name="name"
                maxLength={80}
                defaultValue={v.name}
                placeholder="Main parachute"
              />
            </label>
            {!stored && (
              <label>
                Project name (optional)
                <input
                  name="project"
                  maxLength={80}
                  placeholder="Defaults to design name"
                />
              </label>
            )}
            <div className="actions">
              <button type="button" onClick={() => naming.current?.close()}>
                Cancel
              </button>
              <button type="submit" className="pink">
                Save
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
