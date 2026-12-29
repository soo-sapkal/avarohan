import { useId, useState } from "react";
import { cloth } from "./cloth";
import type { Panel } from "./pattern";
import "./cloth.css";
export function ClothLayout({
  panel,
  patch,
  blocked,
}: {
  panel: Panel;
  patch: (c: Partial<Panel>) => void;
  blocked: boolean;
}) {
  const id = useId();
  const [notice, tell] = useState("");
  const result = cloth(panel);
  const roll = panel.roll;
  async function print() {
    try {
      const data = await (await import("./patternPdf")).checklistPdf(panel);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([new Uint8Array(data)], { type: "application/pdf" }),
      );
      a.download =
        "MOR-checklist-" + panel.name.replace(/[^a-z0-9_-]/gi, "_") + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      tell("Cannot generate the checklist. Check the panel details.");
    }
  }
  return (
    <details className="layout box">
      <summary>Fabric layout &amp; checklist</summary>
      <p>
        Selected panel · {panel.name}{" "}
        {panel.kind === "Practice" ? " · Practice only" : ""}
      </p>
      <div className="actions">
        <label>
          Quantity
          <input
            type="number"
            min={1}
            max={500}
            value={Number.isNaN(panel.quantity) ? "" : (panel.quantity ?? 1)}
            onChange={(e) => patch({ quantity: e.target.valueAsNumber })}
          />
        </label>
        <label>
          Usable fabric width (mm)
          <input
            type="number"
            step="any"
            placeholder="Optional"
            value={roll ?? ""}
            onChange={(e) =>
              patch({
                roll: e.target.value ? e.target.valueAsNumber : undefined,
              })
            }
          />
        </label>
        <button type="button" disabled={blocked} onClick={print}>
          Checklist PDF
        </button>
      </div>
      {notice && <p role="alert">{notice}</p>}
      {blocked ? (
        <p>Resolve drawing warnings before using this layout.</p>
      ) : !result ? (
        <p>Check the source contour and dimensions.</p>
      ) : (
        <>
          <p>
            Cut area · <b>{+result.cut.toPrecision(5)} m²</b> for {result.qty}{" "}
            piece(s).{" "}
            {panel.kind === "Imported" &&
              "Assumes a simple, non-intersecting cut polygon."}
          </p>
          {roll && roll > 0 ? (
            result.across ? (
              <>
                <p>
                  {result.across} across × {result.rows} rows ·{" "}
                  {+result.length.toPrecision(6)} mm of roll ·{" "}
                  <b>{+result.used.toPrecision(5)} m²</b> consumed
                </p>
                <svg
                  role="img"
                  aria-label="Selected panel layout with grain along the roll"
                  viewBox={"0 0 " + roll + " " + result.length}
                >
                  <defs>
                    <g id={id}>
                      {result.radius ? (
                        <>
                          <circle
                            cx={result.radius}
                            cy={result.radius}
                            r={result.radius}
                          />
                          {!!panel.opening && (
                            <circle
                              fill="white"
                              cx={result.radius}
                              cy={result.radius}
                              r={panel.opening / 2}
                            />
                          )}
                        </>
                      ) : (
                        <polygon points={result.points} />
                      )}
                    </g>
                  </defs>
                  {Array.from({ length: result.qty }, (_, i) => (
                    <use
                      key={i}
                      href={"#" + id}
                      x={(i % result.across) * result.width}
                      y={Math.floor(i / result.across) * result.height}
                      fill={i % 2 ? "#fee0ee" : "#fc1e89"}
                      stroke="#151213"
                      strokeWidth={Math.min(result.width, result.height) / 180}
                    />
                  ))}
                </svg>
                <p>
                  ↓ Grain along roll. Fixed orientation, bounding rectangles, no
                  added gap or waste margin. Check clearance independently.
                </p>
              </>
            ) : (
              <p role="alert">One piece exceeds usable width.</p>
            )
          ) : null}
        </>
      )}
    </details>
  );
}
