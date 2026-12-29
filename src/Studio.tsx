import { Results, showNumber } from "./Results";
import { Fabric, estimate } from "./fabric";
import { modes } from "./models";
import { RocketForm } from "./Editors";
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Copy,
  Trash2,
  Columns2,
  ChevronLeft,
  ChevronRight,
  Save,
} from "lucide-react";
import {
  models,
  modelRecord,
  areas,
  assemblies,
  inputs,
  fields,
  assess,
  type Inputs,
  type Model,
} from "./models";
import {
  measures,
  unit,
  encode,
  stale,
  type Project,
  type Design,
} from "./project";
import { Canopy } from "./Canopy";
import "./studio.css";
const blank = (model: Model): Inputs => ({
  name: "",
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
      "Required projected area (m²)": showNumber(values?.required),
      "Projected diameter (m)": showNumber(values?.diameter),
      "Candidate area (m²)": v.candidate,
      "Candidate speed (m/s)": showNumber(values?.speed),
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
export function Studio({
  p,
  save,
  setDraft,
}: {
  setDraft: (value: boolean) => void;
  p: Project;
  save: (p: Project) => void;
}) {
  const [params, setParams] = useSearchParams();
  const requested = models.find((m) => m === params.get("model"));
  const first = requested ? undefined : p.designs[0];
  const [id, select] = useState(first?.id),
    [v, set] = useState(first?.inputs ?? blank(requested ?? models[0])),
    [other, compare] = useState(""),
    [tab, switchTab] = useState(0),
    [notice, notify] = useState(""),
    [dirty, edit] = useState(false);
  const current = p.designs.find((d) => d.id === id),
    second = p.designs.find((d) => d.id === other),
    rocket = p.rocketConfigurations[0];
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
        e.target.closest("a[href]") &&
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
  const numbers = Object.keys(fields) as (keyof typeof fields)[];
  const invalid = numbers.some((k) => v[k] !== undefined && !(v[k]! > 0));
  const referenceMissing = v.cd !== undefined && (!v.area || !v.source.trim());

  function patch(change: Partial<Inputs>) {
    const reset =
      "source" in change || "cd" in change || "area" in change
        ? { referenceId: undefined, referenceRevision: undefined }
        : {};
    set({ ...v, ...reset, ...change });
    notify("");
    edit(true);
  }
  function choose(m: Model) {
    if (m !== v.model)
      patch({
        model: m,
        solver: undefined,
        candidate: undefined,
        source: "",
        area: undefined,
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
    switchTab(0);
    setParams({}, { replace: true });
  }
  function submit() {
    if (!rocket) return;
    if (current && current.revision === Number.MAX_SAFE_INTEGER) {
      notify("Revision limit reached. Duplicate this design.");
      return;
    }
    const parsed = inputs.safeParse(v);
    if (!parsed.success) {
      notify("Check the design name, measurements and reference.");
      switchTab(0);
      return;
    }
    if (
      outdated &&
      !confirm(
        "Link this revision to the current rocket configuration? Review recovery mass separately.",
      )
    )
      return;
    if (!current && p.designs.length >= 24) {
      notify("Project limit reached (24 designs).");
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
    const updated = {
      ...p,
      designs: [next, ...p.designs.filter((d) => d.id !== id)],
    };
    if (new Blob([encode(updated)]).size > 2000000) {
      notify("Project exceeds 2 MB. Shorten notes or remove an alternative.");
      return;
    }
    save(updated);
    select(next.id);
    set(next.inputs);
    edit(false);
    notify("Revision " + next.revision + " recorded");
    setParams({}, { replace: true });
  }
  function numeric(k: keyof typeof fields) {
    const bad = v[k] !== undefined && !(v[k]! > 0);
    return (
      <label>
        {fields[k]}
        <input
          type="number"
          step="any"
          placeholder="—"
          value={v[k] ?? ""}
          aria-invalid={bad}
          onChange={(e) =>
            patch({
              [k]: e.target.value === "" ? undefined : e.target.valueAsNumber,
            })
          }
        />
        {bad && <span className="bad">Enter a positive number.</span>}
      </label>
    );
  }
  return (
    <div className="studio">
      <div className="tools">
        <select
          aria-label="Saved design"
          value={id ?? ""}
          onChange={(e) => open(p.designs.find((d) => d.id === e.target.value))}
        >
          <option value="">New design</option>
          {p.designs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.inputs.name} · R{d.revision}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => open()}>
          <Plus />
          New
        </button>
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
                  save({ ...p, designs });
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
            <Columns2 />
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
        {!second && (
          <button
            type="button"
            className="pink"
            disabled={
              !rocket ||
              invalid ||
              !inputs.safeParse(v).success ||
              referenceMissing ||
              !v.name.trim() ||
              (!dirty && !!current && !outdated)
            }
            onClick={submit}
          >
            <Save />
            {outdated ? "Relink & save" : "Save design"}
          </button>
        )}
      </div>
      {!rocket && (
        <details className="hint">
          <summary>Link a rocket before saving · Add configuration</summary>
          <RocketForm p={p} save={save} />
        </details>
      )}
      {outdated && (
        <p role="alert">
          Stale rocket inputs · Revision {current.rocket.revision} differs from
          the current configuration. Review the mass and assumptions before
          relinking.
        </p>
      )}
      <div role="status">
        {notice ||
          (dirty
            ? "Unsaved design · Export includes saved revisions only."
            : "")}
      </div>
      {second && current ? (
        <Compare a={current} b={second} p={p} />
      ) : (
        <>
          <div className="tabs">
            {["Inputs", "Canopy", "Results"].map((label, i) => (
              <button
                type="button"
                key={label}
                className={tab === i ? "black" : ""}
                onClick={() => switchTab(i)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={"panels tab" + tab}>
            <div className="box controls">
              <small>
                <i />
                Design inputs
              </small>
              <label>
                Design name
                <input
                  placeholder="e.g. Main canopy"
                  maxLength={80}
                  value={v.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              <label>
                Canopy type
                <select
                  value={v.model}
                  onChange={(e) => choose(e.target.value as Model)}
                >
                  {models.map((m) => (
                    <option value={m} key={m}>
                      {modelRecord(m).name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Recovery assembly
                <select
                  value={v.assembly}
                  onChange={(e) =>
                    patch({
                      assembly: e.target.value as Inputs["assembly"],
                      mass: undefined,
                    })
                  }
                >
                  {assemblies.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                Configuration type
                <select
                  value={v.mode ?? ""}
                  onChange={(e) =>
                    patch({
                      mode: (e.target.value || undefined) as Inputs["mode"],
                    })
                  }
                >
                  <option value="">Unspecified</option>
                  {modes.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              {v.mode && (
                <>
                  <label>
                    Assembly name
                    <input
                      maxLength={80}
                      placeholder="e.g. Booster"
                      value={v.group ?? ""}
                      onChange={(e) => patch({ group: e.target.value })}
                    />
                  </label>
                  <label>
                    Stage / canopy role
                    <input
                      maxLength={80}
                      placeholder="e.g. Stage 1 drogue"
                      value={v.role ?? ""}
                      onChange={(e) => patch({ role: e.target.value })}
                    />
                  </label>
                  <label>
                    Identical canopies
                    <input
                      type="number"
                      min="1"
                      value={v.count ?? ""}
                      onChange={(e) =>
                        patch({
                          count: e.target.value ? +e.target.value : undefined,
                        })
                      }
                    />
                  </label>
                  <p>Save a separate design for each role and recovery mass.</p>
                </>
              )}
              {numeric("mass")}
              {v.assembly === "Rocket" &&
                rocket?.values["Recovery mass"] !== undefined && (
                  <button
                    type="button"
                    className="text"
                    onClick={() =>
                      patch({ mass: rocket.values["Recovery mass"] })
                    }
                  >
                    Use rocket mass · {rocket.values["Recovery mass"]} kg
                  </button>
                )}
              {numeric("target")}
              {rocket?.values["Descent rate"] !== undefined && (
                <button
                  type="button"
                  className="text"
                  onClick={() =>
                    patch({ target: rocket.values["Descent rate"] })
                  }
                >
                  Use recorded rate · {rocket.values["Descent rate"]} m/s
                </button>
              )}
              {numeric("density")}
            </div>
            <div className="center">
              <div className="plate">
                <div className="row">
                  <small>Fig. 0{models.indexOf(v.model) + 1}</small>
                  <strong>Illustration</strong>
                </div>
                <Canopy model={v.model} />
                <div className="row">
                  <button
                    type="button"
                    aria-label="Previous canopy"
                    onClick={() =>
                      choose(models[(models.indexOf(v.model) + 8) % 9])
                    }
                  >
                    <ChevronLeft />
                  </button>
                  <h3>{model.name}</h3>
                  <button
                    type="button"
                    aria-label="Next canopy"
                    onClick={() =>
                      choose(models[(models.indexOf(v.model) + 1) % 9])
                    }
                  >
                    <ChevronRight />
                  </button>
                </div>
                <p>{model.description} · Not to scale</p>
              </div>
              <div className="box">
                <small>Configuration</small>
                <h3>{p.name}</h3>
                <Link to="/rocket">
                  {rocket
                    ? "Rocket revision " + rocket.revision
                    : "Add configuration"}{" "}
                  →
                </Link>
                {current && (
                  <details className="snapshot">
                    <summary>
                      Saved rocket inputs · {current.rocket.revision}
                    </summary>
                    {measures.map(
                      (k) =>
                        current.rocket.values[k] !== undefined && (
                          <p key={k}>
                            {k} · {current.rocket.values[k]} {unit(k)}
                          </p>
                        ),
                    )}
                    {current.rocket.sections?.map((s) => (
                      <p key={s.id}>
                        Section {s.id} · {s.mass} kg
                      </p>
                    ))}
                    <p>
                      {current.rocket.source || "No source notes recorded."}
                    </p>
                  </details>
                )}
                {current && (
                  <p>
                    Design R{current.revision} ·{" "}
                    {new Date(current.updatedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
            <div className="side">
              <Results
                v={v}
                patch={patch}
                blocked={
                  outdated
                    ? "Stale configuration. Relink before calculating."
                    : !rocket
                      ? "Add a rocket configuration first."
                      : ""
                }
                revision={dirty || !current ? "Draft" : "R" + current.revision}
              />
              <Fabric materials={p.operations?.material} v={v} patch={patch} />
              <div className="box">
                <small>Reference · v{model.catalogueVersion}</small>
                {p.references?.some((r) => r.model === v.model) && (
                  <label>
                    Project coefficient
                    <select
                      value=""
                      onChange={(e) => {
                        const ref = p.references?.find(
                          (r) => r.id === e.target.value,
                        );
                        if (ref)
                          patch({
                            cd: ref.cd,
                            area: ref.area,
                            source: ref.source,
                            referenceId: ref.id,
                            referenceRevision: ref.revision,
                          });
                      }}
                    >
                      <option value="">Copy a reference…</option>
                      {p.references
                        .filter((r) => r.model === v.model)
                        .map((r) => (
                          <option value={r.id} key={r.id}>
                            Cd {r.cd} · {r.source}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {v.referenceId && (
                  <p>
                    Copied R{v.referenceRevision} ·{" "}
                    {p.references?.find((r) => r.id === v.referenceId)
                      ?.revision === v.referenceRevision
                      ? "Current reference"
                      : "Archived reference"}
                  </p>
                )}
                <Link to="/library">Manage references →</Link>
                <p>
                  No built-in coefficient. Custom values are unreviewed and
                  cleared on canopy change.
                </p>
                <label>
                  Area convention
                  <select
                    value={v.area ?? ""}
                    onChange={(e) =>
                      patch({
                        area: (e.target.value || undefined) as Inputs["area"],
                      })
                    }
                  >
                    <option value="">Select area</option>
                    {areas.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Coefficient source
                  <input
                    placeholder="Citation and applicability"
                    maxLength={400}
                    value={v.source}
                    onChange={(e) => patch({ source: e.target.value })}
                  />
                </label>
                {numeric("cd")}
                {referenceMissing && (
                  <span className="bad">
                    Select an area and enter a source for Cd.
                  </span>
                )}
                <label>
                  Assumptions
                  <textarea
                    maxLength={800}
                    value={v.notes}
                    placeholder="Environment, uncertainty…"
                    onChange={(e) => patch({ notes: e.target.value })}
                  />
                </label>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
