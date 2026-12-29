import { assess, modelRecord, type Inputs } from "./models";
import { gravity, nasa, solver } from "./descent";
export const showNumber = (n?: number) =>
  n === undefined ? "—" : n.toPrecision(4);
export function Results({
  v,
  patch,
  blocked,
  revision,
}: {
  v: Inputs;
  patch: (change: Partial<Inputs>) => void;
  blocked: string;
  revision: string;
}) {
  const model = modelRecord(v.model),
    r = assess(v);
  return (
    <div className="box results">
      <small>
        <i />
        Results · {revision}
      </small>
      {model.status === "unsupported" ? (
        <>
          <h3>Catalogue only</h3>
          <p>{model.limitation}</p>
        </>
      ) : (
        <>
          <label>
            Analysis model
            <select
              value={v.solver ?? ""}
              onChange={(e) =>
                patch({
                  solver: e.target.value ? solver : undefined,
                  candidate: undefined,
                })
              }
            >
              <option value="">Record only</option>
              <option value={solver}>Steady descent</option>
            </select>
          </label>
          {v.solver && (
            <label>
              Candidate projected area (m²)
              <input
                placeholder="Optional"
                type="number"
                step="any"
                value={v.candidate ?? ""}
                onChange={(e) =>
                  patch({
                    candidate:
                      e.target.value === ""
                        ? undefined
                        : e.target.valueAsNumber,
                  })
                }
              />
            </label>
          )}
          <div aria-live="polite">
            {blocked ? (
              <p>{blocked}</p>
            ) : r.status !== "ok" ? (
              <p>
                {!v.mass && v.solver
                  ? "Start with the descending mass, target speed and air density. Add a projected-area coefficient and its source."
                  : r.reason}
              </p>
            ) : (
              <>
                <h3>Steady descent estimate</h3>
                <dl>
                  <dt>Required projected area</dt>
                  <dd>{showNumber(r.values.required)} m²</dd>
                  <dt>Equivalent projected diameter</dt>
                  <dd>{showNumber(r.values.diameter)} m</dd>
                  {r.values.speed !== undefined && (
                    <>
                      <dt>Candidate terminal speed</dt>
                      <dd>{showNumber(r.values.speed)} m/s</dd>
                    </>
                  )}
                </dl>
                <p>
                  Projected dimensions only. Do not use as cutting dimensions.
                </p>
              </>
            )}
          </div>
          {v.solver && (
            <details>
              <summary>Method and assumptions</summary>
              <p>
                {solver} · {model.name} · {revision}
              </p>
              <p>
                A = 2mg / (ρ Cd v²). Diameter = √(4A / π). Candidate speed =
                √(2mg / (ρ Cd A)). Displayed to four significant figures.
              </p>
              <p>
                {model.limitation} Use the full suspended system mass including
                recovery gear. Assumes constant air density and Cd. Excludes
                lift, opening loads, transients, vehicle drag and canopy
                interaction.
              </p>
              <p>
                Cd source · {v.source || "Missing"} ·{" "}
                {v.area || "Area unspecified"}. User coefficients are
                unverified.
              </p>
              <p>
                <a href={nasa} target="_blank" rel="noreferrer">
                  NASA Glenn · Velocity During Recovery
                </a>
              </p>
              <p>
                <a
                  href="https://physics.nist.gov/cgi-bin/cuu/Value?gn="
                  target="_blank"
                  rel="noreferrer"
                >
                  NIST · g = {gravity} m/s²
                </a>
              </p>
            </details>
          )}
        </>
      )}
    </div>
  );
}
