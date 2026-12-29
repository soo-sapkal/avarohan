import { assess, modelRecord, type Inputs } from "./models";
import { gravity, nasa } from "./descent";
import {
  checking,
  dimensionCheck,
  outline,
  basis,
  type Values,
} from "./projection";
import { Projection } from "./Geometry";
export const showNumber = (n?: number) =>
  n === undefined ? "—" : n.toPrecision(4);

function Formula({ v, x }: { v: Inputs; x?: Values }) {
  const shape = outline(v.model);
  const check = checking(v);
  const n = showNumber;
  const width = x?.secondary,
    diameter = x?.diameter;
  const c =
    v.model === "cruciform"
      ? "2r − r²"
      : v.model === "elliptical"
        ? "πr / 4"
        : v.model === "toroidal"
          ? "π (1 − r²) / 4"
          : "π / 4";
  return (
    <details className="formula">
      <summary>View formula</summary>
      <p>
        m = descending mass (kg), ρ = air density (kg/m³), Cd = drag
        coefficient, g = {gravity} m/s². A = projected area (m²), v = speed
        (m/s).
      </p>
      <b>Weight equals drag</b>
      <code>mg = ρ Cd A v² / 2</code>
      <code>{check ? "v = √(2mg / (ρ Cd A))" : "A = 2mg / (ρ Cd v²)"}</code>
      {x && (
        <code>
          {check
            ? `√(2 × ${v.mass} × ${gravity} / (${v.density} × ${v.cd} × ${n(x.area)})) ≈ ${n(x.speed)} m/s`
            : `2 × ${v.mass} × ${gravity} / (${v.density} × ${v.cd} × ${v.target}²) = ${n(x.area)} m²`}
        </code>
      )}
      <b>{shape.shape}</b>
      <p>{shape.label} (m).</p>
      <code>A = {shape.formula}</code>
      {x &&
        diameter !== undefined &&
        (dimensionCheck(v) ? (
          <code>
            {v.model === "cruciform"
              ? `2 × ${diameter} × ${width} − ${width}²`
              : v.model === "toroidal"
                ? `π × (${diameter}² − ${width}²) / 4`
                : v.model === "elliptical"
                  ? `π × ${diameter} × ${width} / 4`
                  : `π × ${diameter}² / 4`}{" "}
            ≈ {n(x.area)} m²
          </code>
        ) : (
          <>
            {shape.secondary && <p>r = B / D = {v.ratio}%</p>}
            <code>
              D = √(A / ({c})) = √({n(x.area)} / {n(x.area / diameter ** 2)}) ≈{" "}
              {n(diameter)} m
            </code>
            {width !== undefined && (
              <code>
                B = D × r ≈ {n(diameter)} × {v.ratio} / 100 ≈ {n(width)} m
              </code>
            )}
          </>
        ))}
      {x?.hole && (
        <>
          <b>Spill hole</b>
          <code>
            d / {shape.secondary ? "B" : "D"} × 100 = {n(x.holePercent)}%<br />π
            d² / 4 ≈ π × {n(x.hole)}² / 4 ≈ {n(x.holeArea)} m²
          </code>
          <p>
            The opening is recorded separately. No drag adjustment is inferred.
          </p>
        </>
      )}
      {!check && v.candidate && x?.speed && (
        <code>
          Candidate speed = √({n(x.factor)} / {v.candidate}) ≈ {n(x.speed)} m/s
        </code>
      )}
      <p>
        Results use unrounded inputs and display four significant figures.
        Single fully inflated canopy, constant density and Cd, steady vertical
        motion. Excludes lift, inflation, interactions and vehicle drag.
      </p>
      <p>
        {basis(v.model)} Source · {v.source || "Missing"}. User coefficients are
        unverified.
      </p>
      <p>{v.solver}</p>
      <a href={nasa} target="_blank" rel="noreferrer">
        NASA Glenn · Recovery
      </a>
      <br />
      <a
        href="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/"
        target="_blank"
        rel="noreferrer"
      >
        NASA Glenn · Reference area
      </a>
      <br />
      <a
        href={"https://mathworld.wolfram.com/" + shape.ref + ".html"}
        target="_blank"
        rel="noreferrer"
      >
        Geometry · MathWorld
      </a>
      <br />
      <a
        href="https://physics.nist.gov/cgi-bin/cuu/Value?gn="
        target="_blank"
        rel="noreferrer"
      >
        NIST · Gravity
      </a>
    </details>
  );
}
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
  const m = modelRecord(v.model),
    r = assess(v),
    shape = outline(v.model),
    check = checking(v);
  const x = !blocked && r.status === "ok" ? r.values : undefined;
  return (
    <div className="box results">
      <small>
        <i />
        Results · {revision}
      </small>
      {m.status === "unsupported" ? (
        <>
          <h3>Catalogue only</h3>
          <p>{m.limitation}</p>
        </>
      ) : !v.solver ? (
        <p>Record only. Choose Size or Check to enable a steady estimate.</p>
      ) : (
        <>
          <h3>{check ? "Check descent" : "Size a parachute"}</h3>
          <div aria-live="polite">
            {x ? (
              <dl>
                {check && (
                  <>
                    <dt>Estimated descent speed</dt>
                    <dd>{showNumber(x.speed)} m/s</dd>
                  </>
                )}
                <dt>{check ? "Projected area" : "Required projected area"}</dt>
                <dd>{showNumber(x.area)} m²</dd>
                {x.diameter !== undefined && (
                  <>
                    <dt>{shape.primary}</dt>
                    <dd>{showNumber(x.diameter)} m</dd>
                  </>
                )}
                {x.secondary !== undefined && (
                  <>
                    <dt>{shape.secondary}</dt>
                    <dd>{showNumber(x.secondary)} m</dd>
                  </>
                )}
                {x.hole !== undefined && (
                  <>
                    <dt>Spill-hole diameter</dt>
                    <dd>{showNumber(x.hole)} m</dd>
                    <dt>Opening area</dt>
                    <dd>{showNumber(x.holeArea)} m²</dd>
                  </>
                )}
                {!check && x.speed !== undefined && (
                  <>
                    <dt>Candidate speed</dt>
                    <dd>{showNumber(x.speed)} m/s</dd>
                  </>
                )}
              </dl>
            ) : (
              <p>{blocked || (r.status !== "ok" && r.reason)}</p>
            )}
          </div>
          {x && !x.diameter && (
            <p>Enter the outline ratio to resolve both dimensions.</p>
          )}
          {x && <Projection v={v} values={x} />}
          <p>
            {check
              ? "Use deployed measurements only."
              : "Size from your target descent rate."}{" "}
            Projected dimensions cannot be used for cutting.
          </p>
          <Formula v={v} x={x} />
          {!check && v.candidate !== undefined && (
            <label>
              Candidate projected area (m²)
              <input
                type="number"
                step="any"
                value={v.candidate}
                onChange={(e) =>
                  patch({
                    candidate: e.target.value
                      ? e.target.valueAsNumber
                      : undefined,
                  })
                }
              />
            </label>
          )}
          <button
            type="button"
            className="text"
            onClick={() =>
              patch({
                solver: undefined,
                direction: undefined,
                known: undefined,
                span: undefined,
                width: undefined,
                projected: undefined,
                candidate: undefined,
                ratio: undefined,
                spill: undefined,
                opening: undefined,
                confirmed: undefined,
              })
            }
          >
            Switch to record only
          </button>
        </>
      )}
      <details className="capabilities">
        <summary>Shape support</summary>
        <p>
          Preview · Illustration
          <br />
          Descent · {m.modelVersion ? "Steady projection" : "Unavailable"}
          <br />
          Cutting · {m.cutting}
        </p>
      </details>
    </div>
  );
}
