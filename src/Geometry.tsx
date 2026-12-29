import { useState } from "react";
import { ArrowDownToLine, ScanLine } from "lucide-react";
import {
  checking,
  dimensionCheck,
  outline,
  projectionSolver,
  supported,
  geometryIssue,
  type Values,
} from "./projection";
import { convert, toSI } from "./project";
import type { Inputs } from "./models";

type Props = { v: Inputs; patch: (p: Partial<Inputs>) => void };
export function Modes({ v, patch }: Props) {
  if (!supported(v.model)) return null;
  const change = (direction: "size" | "check") =>
    patch({
      solver: projectionSolver,
      direction,
      known: direction === "check" ? "area" : undefined,
      projected: direction === "check" ? v.candidate : undefined,
      candidate: undefined,
      target: direction === "size" ? v.target : undefined,
      span: undefined,
      width: undefined,
      confirmed: false,
    });
  return (
    <fieldset className="intent" aria-label="Calculation">
      <button
        type="button"
        aria-pressed={!!v.solver && !checking(v)}
        onClick={() => {
          if (!v.solver || checking(v)) change("size");
        }}
      >
        <ArrowDownToLine />
        Size
      </button>
      <button
        type="button"
        aria-pressed={!!v.solver && checking(v)}
        onClick={() => {
          if (!v.solver || !checking(v)) change("check");
        }}
      >
        <ScanLine />
        Check
      </button>
    </fieldset>
  );
}
export function Geometry({ v, patch }: Props) {
  const [unit, setUnit] = useState("m");
  const { primary, secondary } = outline(v.model);
  const issue = geometryIssue(v);
  const field = (
    key: "span" | "width" | "ratio" | "opening" | "projected",
    label: string,
    length = false,
  ) => {
    const n = v[key];
    return (
      <label>
        {label}
        {length ? " (" + unit + ")" : ""}
        <input
          type="number"
          step="any"
          placeholder="—"
          value={n === undefined ? "" : length ? convert(n, "SI", unit) : n}
          onChange={(e) =>
            patch({
              [key]: !e.target.value
                ? undefined
                : length
                  ? toSI(e.target.valueAsNumber, unit)
                  : e.target.valueAsNumber,
            })
          }
        />
      </label>
    );
  };
  if (!supported(v.model) || !v.solver) return null;
  const units = (
    <select
      aria-label="Dimension unit"
      value={unit}
      onChange={(e) => setUnit(e.target.value)}
    >
      {["m", "cm", "mm"].map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
  return (
    <>
      {checking(v) && (
        <>
          <label>
            Known measurement
            <select
              value={v.known ?? "area"}
              onChange={(e) =>
                patch({
                  known: e.target.value as Inputs["known"],
                  span: undefined,
                  width: undefined,
                  ratio: undefined,
                  projected: undefined,
                })
              }
            >
              <option value="area">Projected area</option>
              <option value="dimensions">Projected dimensions</option>
            </select>
          </label>
          {dimensionCheck(v) ? (
            <>
              <div className="measure-unit">Deployed dimensions{units}</div>
              {field("span", primary, true)}
              {secondary && field("width", secondary, true)}
            </>
          ) : (
            field("projected", "Known projected area (m²)")
          )}
        </>
      )}
      {secondary &&
        !dimensionCheck(v) &&
        field(
          "ratio",
          secondary + " / " + primary.toLowerCase() + " (%) · optional",
        )}
      {v.model !== "toroidal" ? (
        <>
          <label>
            Spill hole
            <select
              value={v.spill ?? ""}
              onChange={(e) =>
                patch({
                  solver: projectionSolver,
                  spill: (e.target.value as Inputs["spill"]) || undefined,
                  opening: undefined,
                })
              }
            >
              <option value="">None</option>
              <option value="diameter">Diameter</option>
              <option value="percent">Diameter ratio (%)</option>
            </select>
          </label>
          {v.spill === "diameter" && (
            <>
              {!dimensionCheck(v) && (
                <div className="measure-unit">Diameter unit{units}</div>
              )}
              {field("opening", "Spill-hole diameter", true)}
            </>
          )}
          {v.spill === "percent" &&
            field(
              "opening",
              "Hole diameter / " +
                (secondary || primary).toLowerCase() +
                " (%)",
            )}
          {v.spill && (
            <p>
              Opening area is separate. Cd must cover this opening and use the
              full outline.
            </p>
          )}
        </>
      ) : (
        <p>
          The central opening defines the ring. No separate spill hole is
          assumed.
        </p>
      )}
      {issue && <p className="bad">{issue}</p>}
    </>
  );
}
export function BuildNotes({ v, patch }: Props) {
  const field = (
    k: "gores" | "lines" | "lineLength" | "hem" | "seam",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type="number"
        step={k === "gores" || k === "lines" ? 1 : "any"}
        value={v[k] ?? ""}
        onChange={(e) =>
          patch({ [k]: e.target.value ? e.target.valueAsNumber : undefined })
        }
      />
    </label>
  );
  return (
    <details className="construction box">
      <summary>Construction notes</summary>
      <p>
        Line and gore counts update the illustration. Flat cutting dimensions
        are entered separately in Manufacture.
      </p>
      {["hemispherical", "elliptical", "toroidal"].includes(v.model) &&
        field("gores", "Gore count")}
      {field("lines", "Suspension line count")}
      {field("lineLength", "Line length (m)")}
      {field("seam", "Seam allowance (mm)")}
      {field("hem", "Hem allowance (mm)")}
      <label>
        Reinforcement
        <textarea
          maxLength={250}
          value={v.reinforcement ?? ""}
          onChange={(e) => patch({ reinforcement: e.target.value })}
        />
      </label>
    </details>
  );
}
export function Projection({ v, values }: { v: Inputs; values: Values }) {
  const { diameter: D, secondary: B, hole } = values;
  if (!D) return null;
  const b = B ? (B / D) * 100 : 100;
  return (
    <div className="projected">
      <svg
        viewBox="-54 -54 108 108"
        role="img"
        aria-label="Projected outline with scaled opening"
        fill="#fc1e89"
        stroke="#151213"
        strokeWidth="1.6"
      >
        {v.model === "cruciform" ? (
          <path
            d={`M${-b / 2} -50h${b}V${-b / 2}H50v${b}H${b / 2}V50h${-b}V${b / 2}H-50v${-b}H${-b / 2}Z`}
          />
        ) : (
          <ellipse rx="50" ry={v.model === "elliptical" ? b / 2 : 50} />
        )}
        {(hole || v.model === "toroidal") && (
          <circle r={hole ? (50 * hole) / D : b / 2} fill="white" />
        )}
      </svg>
      <div>
        <small>Top view</small>
        <b>{outline(v.model).shape}</b>
        <p>
          {hole
            ? "Spill hole shown to scale"
            : v.model === "toroidal"
              ? "Central opening"
              : "Deployed outline"}
        </p>
      </div>
    </div>
  );
}
