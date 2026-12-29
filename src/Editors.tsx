import { Mapping } from "./Mapping";
import type { RocketConfig } from "./project";
import {
  type Project,
  measures,
  type Units,
  choices,
  metric,
  displayUnit,
  convert,
  create,
  toSI,
} from "./project";
import { useState } from "react";
type Props = { p?: Project; save: (p: Project) => void };
export function Editor({ p, save }: Props) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const get = (k: string) => String(data.get(k)).trim();
        save({
          ...(p || create("", "", "")),
          name: get("name"),
          identifier: get("identifier"),
          author: get("author"),
          revision: Number(get("revision")),
          notes: get("notes"),
          sample: false,
        });
      }}
    >
      {(["name", "identifier", "author", "revision"] as const).map((k) => (
        <label key={k}>
          {k === "name" ? "Project name" : k}
          <input
            name={k}
            defaultValue={p?.[k] ?? (k === "revision" ? 1 : "")}
            required
            pattern=".*\S.*"
            maxLength={80}
            type={k === "revision" ? "number" : "text"}
            min="1"
            max="9007199254740991"
          />
        </label>
      ))}
      <label>
        Notes
        <textarea name="notes" maxLength={4000} defaultValue={p?.notes} />
      </label>
      <button type="submit" className="pink">
        {p ? "Save changes" : "Create project"}
      </button>
    </form>
  );
}
export function RocketForm({ p, save }: Required<Props>) {
  const r = p.rocketConfigurations[0];
  const [units, setUnits] = useState<Units>(metric);
  const [rows, changeRows] = useState(
    (r?.sections ?? []).map((s) => ({ ...s, key: crypto.randomUUID() })),
  );
  const [error, warn] = useState("");
  return (
    <form
      className="box"
      onChange={(e) => {
        if (e.target instanceof HTMLInputElement)
          e.target.setCustomValidity("");
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const values: Partial<Record<(typeof measures)[number], number>> = {};
        for (const k of measures) {
          if (!data.get(k)) continue;
          const n = toSI(Number(data.get(k)), displayUnit(k, units));
          if (!Number.isFinite(n) || (n <= 0 && k !== "Launch elevation")) {
            const field = e.currentTarget.elements.namedItem(
              k,
            ) as HTMLInputElement;
            field.setCustomValidity("Enter a positive, finite measurement.");
            field.reportValidity();
            return;
          }
          values[k] = n;
        }
        const sections = rows.map((row) => ({
          id: String(data.get(row.key)).trim(),
          mass: toSI(Number(data.get(row.key + "mass")), units.mass),
        }));
        if (
          new Set(sections.map((s) => s.id)).size !== sections.length ||
          sections.some((s) => !s.id || !Number.isFinite(s.mass) || s.mass <= 0)
        ) {
          warn("Enter unique section IDs and positive masses.");
          return;
        }
        save({
          ...p,
          rocketConfigurations: [
            {
              revision: String(data.get("revision")).trim(),
              values,
              sections,
              origin: String(data.get("origin")) as RocketConfig["origin"],
              source: String(data.get("source")),
            },
          ],
        });
      }}
    >
      <div className="row">
        <h2>{p.name}</h2>
        <div className="actions">
          {(["mass", "length"] as const).map((kind) => (
            <label key={kind}>
              {kind === "mass" ? "Mass unit" : "Length unit"}
              <select
                aria-label={kind === "mass" ? "Mass unit" : "Length unit"}
                value={units[kind]}
                onChange={(e) => {
                  const next = { ...units, [kind]: e.target.value };
                  const form = e.currentTarget.form!;
                  const changes: Array<[HTMLInputElement, number]> = [];
                  for (const key of [
                    ...measures,
                    ...rows.map((row) => row.key + "mass"),
                  ]) {
                    const from = displayUnit(key, units),
                      to = displayUnit(key, next);
                    const field = form.elements.namedItem(
                      key,
                    ) as HTMLInputElement;
                    if (from === to || !field.value) continue;
                    const n = convert(field.valueAsNumber, from, to);
                    if (
                      !Number.isFinite(n) ||
                      (n === 0 && field.valueAsNumber !== 0)
                    ) {
                      warn("Value outside the supported unit range.");
                      return;
                    }
                    changes.push([field, n]);
                  }
                  for (const [field, n] of changes) field.value = String(n);
                  setUnits(next);
                }}
              >
                {choices[kind].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <label>
        Configuration revision
        <input
          required
          pattern=".*\S.*"
          maxLength={80}
          name="revision"
          defaultValue={r?.revision}
        />
      </label>
      <label>
        Input source
        <select name="origin" defaultValue={r?.origin}>
          <option>Raw data</option>
          <option>OpenRocket</option>
          <option>RocketPy</option>
        </select>
      </label>
      <Mapping units={units} />
      <section>
        {measures.map((k) => (
          <label key={k}>
            {k} ({displayUnit(k, units)} )
            <input
              name={k}
              type="number"
              step="any"
              defaultValue={r?.values[k]}
            />
          </label>
        ))}
      </section>
      <h3>Rocket sections</h3>
      {rows.map((row, i) => (
        <div className="sectionrow" key={row.key}>
          <label>
            Section ID
            <input
              required
              maxLength={80}
              name={row.key}
              defaultValue={row.id}
            />
          </label>
          <label>
            Section mass ({units.mass})
            <input
              type="number"
              required
              step="any"
              name={row.key + "mass"}
              defaultValue={row.mass || ""}
            />
          </label>
          <button
            type="button"
            onClick={() =>
              changeRows(rows.filter((item) => item.key !== row.key))
            }
          >
            Remove {i + 1}
          </button>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      {rows.length < 20 && (
        <button
          type="button"
          onClick={() =>
            changeRows([...rows, { key: crypto.randomUUID(), id: "", mass: 0 }])
          }
        >
          Add section
        </button>
      )}
      <label>
        Source notes and assumptions
        <textarea name="source" defaultValue={r?.source} maxLength={4000} />
      </label>
      <button type="submit" className="pink">
        Save configuration
      </button>
    </form>
  );
}
