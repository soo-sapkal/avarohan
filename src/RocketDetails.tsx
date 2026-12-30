import { useState } from "react";
import { Mapping } from "./Mapping";
import {
  choices,
  metric,
  displayUnit,
  convert,
  toSI,
  type Units,
  type RocketConfig,
} from "./project";

const keys = [
  "Rocket mass",
  "Length",
  "Diameter",
  "Expected apogee",
  "Descent rate",
] as const;
export function RocketDetails({
  csv,
  rocket,
  update,
}: {
  csv?: boolean;
  rocket: RocketConfig;
  update: (r: RocketConfig) => void;
}) {
  const [units, setUnits] = useState<Units>(metric);
  function apply(data: Record<string, string>, source = rocket.source) {
    const values = { ...rocket.values };
    for (const k of keys) {
      if (!(k in data)) continue;
      if (!data[k]) delete values[k];
      else values[k] = toSI(Number(data[k]), displayUnit(k, units));
    }
    update({ ...rocket, values, source });
  }
  return (
    <details key={String(csv)} open={csv} className="rocket-fold box">
      <summary>
        Rocket details <span>Optional</span>
      </summary>
      <form onSubmit={(e) => e.preventDefault()}>
        <Mapping units={units} apply={apply} expanded={csv} />{" "}
        <div className="rocket-grid">
          {(["mass", "length"] as const).map((k) => (
            <label key={k}>
              {k === "mass" ? "Mass unit" : "Length unit"}
              <select
                value={units[k]}
                onChange={(e) => setUnits({ ...units, [k]: e.target.value })}
              >
                {choices[k].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          ))}
          {keys.map((k) => {
            const unit = displayUnit(k, units),
              value = rocket.values[k];
            return (
              <label key={k}>
                {k} ({unit})
                <input
                  type="number"
                  step="any"
                  name={k}
                  value={value === undefined ? "" : convert(value, "SI", unit)}
                  onChange={(e) => apply({ [k]: e.target.value })}
                />
                {value !== undefined && !(value > 0) && (
                  <span className="bad">Enter a positive measurement.</span>
                )}
              </label>
            );
          })}
          <label>
            Input source
            <select
              name="origin"
              value={rocket.origin ?? "Raw data"}
              onChange={(e) =>
                update({
                  ...rocket,
                  origin: e.target.value as RocketConfig["origin"],
                })
              }
            >
              <option>Raw data</option>
              <option>OpenRocket</option>
              <option>RocketPy</option>
            </select>
          </label>
        </div>
        <label>
          Source notes
          <textarea
            name="source"
            maxLength={4000}
            value={rocket.source}
            onChange={(e) => update({ ...rocket, source: e.target.value })}
          />
        </label>
      </form>
    </details>
  );
}
