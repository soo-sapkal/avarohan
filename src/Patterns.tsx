import { ClothLayout } from "./ClothLayout";
import { assess } from "./models";
import { useState, useRef } from "react";
import { Download, Upload, Undo2, Plus, Trash2 } from "lucide-react";
import { type Project, stale } from "./project";
import {
  type Pattern,
  type Panel,
  type Drawing,
  initial,
  practice,
  plan,
  drawing,
  spec,
  layers,
  sheets,
  readSvg,
} from "./pattern";
import { Board } from "./Board";
import { csv, dxf, svg } from "./patternFiles";
import "./pattern.css";
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Unable to generate file.";
export function Patterns({
  guided,
  p,
  save,
  owner,
}: {
  p: Project;
  save: (p: Project) => boolean;
  owner?: string;
  guided?: boolean;
}) {
  const [s, set] = useState(p.pattern ?? initial),
    [notice, tell] = useState(""),
    [busy, wait] = useState(false),
    format = s.format,
    [history, remember] = useState<Panel["notes"][]>([]);
  const file = useRef<HTMLInputElement>(null),
    job = useRef<AbortController | undefined>(undefined);
  const panel = s.panels[s.active],
    imported = panel.kind === "Imported",
    full = format === "Full-size PDF",
    print = format.endsWith("PDF");
  const linked = p.designs.find((d) => d.id + "@" + d.revision === s.design);
  const old =
    !!s.design && (!linked || stale(linked, p.rocketConfigurations[0]));
  const estimate = linked && !old ? assess(linked.inputs) : undefined;
  let d: Drawing | undefined,
    layout: ReturnType<typeof plan> | undefined,
    problem = "";
  try {
    if (panel.opening && panel.opening >= panel.width)
      throw Error("Flat opening must be smaller than the stitch diameter.");
    if (!spec.safeParse(s).success)
      throw Error(
        "Check dimensions (50–10,000 mm), allowance (0–100 mm), labels and file name.",
      );
    d = drawing(panel, s.visible);
    if (!d.marks.some((m) => m.closed || m.radius))
      throw Error("Enable a contour layer.");
    if (print) layout = plan(s, d, full);
  } catch (e) {
    problem = message(e);
  }
  function update(change: Partial<Pattern>) {
    const next = { ...s, ...change };
    set(next);
    tell("");
    if (!spec.safeParse(next).success) {
      tell(
        "Unsaved changes. Check dimensions, printable ASCII labels and the file name.",
      );
      return;
    }
    // The parent checks the size of the complete project, including other sets.
    if (!save({ ...p, pattern: next })) set(s);
  }
  function patch(change: Partial<Panel>) {
    update({
      panels: s.panels.map((item, i) =>
        i === s.active ? { ...item, ...change } : item,
      ),
    });
  }
  function annotate(notes: Panel["notes"]) {
    remember([...history.slice(-29), panel.notes]);
    patch({ notes });
  }
  function append(items: Panel[]) {
    if (s.panels.length + items.length > 24) {
      tell("Use at most 24 panels per project.");
      return;
    }
    const next = { panels: [...s.panels, ...items], active: s.panels.length };
    if (!spec.safeParse({ ...s, ...next }).success) {
      tell(
        "Check labels, point coordinates and dimensions. Use printable ASCII IDs up to 48 characters.",
      );
      return;
    }
    remember([]);
    update(
      items[0].kind === "Imported"
        ? {
            ...next,
            visible: s.visible.filter(
              (l) => !["Centerline", "Grain", "Panel ID"].includes(l),
            ),
          }
        : next,
    );
  }
  function number(
    label: string,
    key: "width" | "height" | "seam" | "margin" | "overlap",
    paper = false,
  ) {
    const value = paper ? s[key as "margin"] : panel[key as "width"];
    return (
      <label>
        {label}
        <input
          type="number"
          step="any"
          min="0"
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => {
            const n = e.target.valueAsNumber;
            if (paper) update({ [key]: n });
            else patch({ [key]: n });
          }}
        />
      </label>
    );
  }
  function toggle(
    label: string,
    key: "overview" | "marks" | "numbers" | "calibration",
  ) {
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={s[key]}
          onChange={() => update({ [key]: !s[key] })}
        />
        {label}
      </label>
    );
  }
  async function download() {
    if (!d || problem) return;
    const task = new AbortController();
    job.current = task;
    wait(true);
    tell("");
    try {
      const ext = print ? "pdf" : format.toLowerCase();
      const data = print
        ? new Uint8Array(
            await (await import("./patternPdf")).pdf(s, d, full, task.signal),
          )
        : format === "SVG"
          ? svg(d, panel)
          : format === "CSV"
            ? csv(panel, d)
            : dxf(d);
      if (task.signal.aborted) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([data], {
          type: print
            ? "application/pdf"
            : format === "SVG"
              ? "image/svg+xml"
              : "text/plain",
        }),
      );
      a.download = s.file + "-" + (s.active + 1) + "." + ext;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      tell("Exported " + a.download);
    } catch (e) {
      tell(task.signal.aborted ? "Export cancelled." : message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="patterns">
      <div className="actions">
        <label className="panelpick">
          Panel{" "}
          <select
            aria-label="Panel"
            value={s.active}
            onChange={(e) => {
              remember([]);
              update({ active: +e.target.value });
            }}
          >
            {s.panels.map((m, i) => (
              <option key={i} value={i}>
                {i + 1} · {m.name} / {m.kind}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() =>
            append([
              {
                ...practice(),
                name: "P-" + String(s.panels.length + 1).padStart(2, "0"),
              },
            ])
          }
        >
          <Plus />
          Practice
        </button>
        <button
          type="button"
          onClick={() =>
            append([
              {
                ...practice(),
                name: "Disk-" + (s.panels.length + 1),
                kind: "Flat circular",
                source: "User-defined flat disk",
                seam:
                  linked &&
                  !old &&
                  linked.inputs.model === "flat" &&
                  linked.inputs.seam !== undefined &&
                  linked.inputs.seam <= 100
                    ? linked.inputs.seam
                    : 10,
                width: 400,
                height: 400,
              },
            ])
          }
        >
          <Plus />
          Flat disk
        </button>
        <button type="button" onClick={() => file.current?.click()}>
          <Upload />
          Import SVG
        </button>
        <input
          ref={file}
          hidden
          type="file"
          accept=".svg"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 256000) throw Error("Maximum SVG size is 256 KB.");
              const items = readSvg(await f.text(), f.name);
              if (
                confirm(
                  "Import " +
                    items.length +
                    " polygon panel(s) from " +
                    f.name +
                    " at " +
                    items[0].width +
                    " × " +
                    items[0].height +
                    " mm? Each uses the source canvas.",
                )
              )
                append(items);
            } catch (err) {
              tell(message(err));
            }
          }}
        />
        {s.panels.length > 1 && (
          <button
            type="button"
            aria-label="Delete panel"
            onClick={() => {
              if (confirm("Delete panel " + panel.name + " and its notes?")) {
                remember([]);
                update({
                  panels: s.panels.filter((_, i) => i !== s.active),
                  active: 0,
                });
              }
            }}
          >
            <Trash2 />
          </button>
        )}
      </div>
      {linked && !old && (
        <p className="link-note">
          {linked.inputs.name} ·{" "}
          {linked.inputs.model === "flat"
            ? "Check flat measurements independently."
            : "No automatic cutting model. Import a reviewed polygon SVG for this canopy."}
          {estimate?.status === "ok" && estimate.values.hole !== undefined && (
            <>
              {" "}
              Projected spill hole ·{" "}
              {(estimate.values.hole * 1000).toPrecision(4)} mm. Enter the flat
              cut opening separately.
            </>
          )}
          {linked.inputs.seam !== undefined && (
            <> Recorded seam · {linked.inputs.seam} mm.</>
          )}
          {linked.inputs.gores !== undefined && (
            <> Recorded gores · {linked.inputs.gores}.</>
          )}
        </p>
      )}
      {(notice || problem || old) && (
        <p role="alert">
          {problem ||
            notice ||
            "Design revision changed. Review the drawing and update its design link."}
        </p>
      )}
      <ClothLayout panel={panel} patch={patch} blocked={!!problem || old} />
      <div className="workbench">
        <div className="box settings">
          <small>
            <i />
            Geometry · mm
          </small>
          <h3>{panel.kind}</h3>
          <p>
            {imported
              ? panel.source + " · Original coordinates locked."
              : panel.kind === "Practice"
                ? "Synthetic panel for print checks only."
                : "Enter a measured flat stitch diameter. Opening is a cut line with no automatic inner allowance."}
          </p>
          <label>
            Panel ID
            <input
              maxLength={48}
              value={panel.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <label>
            Source revision
            <input
              maxLength={48}
              value={panel.revision}
              onChange={(e) => patch({ revision: e.target.value })}
            />
          </label>
          {!imported && (
            <>
              {number(
                panel.kind === "Practice" ? "Base width" : "Stitch diameter",
                "width",
              )}
              {panel.kind === "Practice" && number("Height", "height")}
              {number("Seam allowance", "seam")}
              {panel.kind === "Flat circular" && (
                <label>
                  Flat opening cut diameter (mm)
                  <input
                    type="number"
                    placeholder="None"
                    min="0"
                    step="any"
                    value={panel.opening ?? ""}
                    onChange={(e) =>
                      patch({
                        opening: e.target.value
                          ? e.target.valueAsNumber
                          : undefined,
                      })
                    }
                  />
                </label>
              )}
            </>
          )}
          <label>
            Drawing set linked to
            <select
              value={s.design}
              onChange={(e) => update({ design: e.target.value })}
            >
              {!owner && <option value="">Independent</option>}
              {s.design && !linked && (
                <option value={s.design}>Prior revision</option>
              )}
              {p.designs
                .filter((x) => !owner || owner === x.id)
                .map((x) => (
                  <option key={x.id} value={x.id + "@" + x.revision}>
                    {x.inputs.name} R{x.revision}
                  </option>
                ))}
            </select>
          </label>
          <p>Link for traceability only. Review dimensions independently.</p>
          <small>Visible layers</small>
          {layers.map((l) => (
            <label key={l} className="check">
              <input
                type="checkbox"
                disabled={
                  imported ? l === "Cut" || l === "Stitch" : l === "Source"
                }
                checked={
                  s.visible.includes(l) &&
                  (imported ? l !== "Cut" && l !== "Stitch" : l !== "Source")
                }
                onChange={() =>
                  update({
                    visible: s.visible.includes(l)
                      ? s.visible.filter((v) => v !== l)
                      : [...s.visible, l],
                  })
                }
              />
              {l}
            </label>
          ))}
        </div>
        <div className="middle">
          {d && (
            <Board
              key={s.active + panel.source}
              d={d}
              layout={layout}
              add={([x, y]) => {
                const text = prompt(
                  "Annotation (up to 48 printable ASCII characters)",
                )?.trim();
                if (!text) return;
                if (
                  !/^[ -~]{1,48}$/.test(text) ||
                  panel.notes.length >= 30 ||
                  x < 0 ||
                  y < 2 ||
                  x + d.offset + 2.2 * text.length > d.width ||
                  y > d.height - 3
                ) {
                  tell(
                    "Keep the label inside the canvas. Up to 30 ASCII notes, 48 characters each.",
                  );
                  return;
                }
                annotate([...panel.notes, { x, y, text }]);
              }}
            />
          )}
          <div className="box">
            <div className="row">
              <small>Annotations · {panel.notes.length}</small>
              <button
                type="button"
                disabled={!history.length}
                onClick={() => {
                  patch({ notes: history[history.length - 1] });
                  remember(history.slice(0, -1));
                }}
              >
                <Undo2 />
                Undo
              </button>
            </div>
            {panel.notes.length === 0 && (
              <p>Choose T and click the drawing to place a label.</p>
            )}
            {panel.notes.map((n, i) => (
              <div className="row" key={i}>
                <button
                  type="button"
                  onClick={() => {
                    const text = prompt("Edit annotation", n.text)?.trim();
                    if (text && /^[ -~]{1,48}$/.test(text))
                      annotate(
                        panel.notes.map((v, j) =>
                          i === j ? { ...v, text } : v,
                        ),
                      );
                  }}
                >
                  {n.text}
                </button>
                <button
                  type="button"
                  aria-label="Remove annotation"
                  onClick={() =>
                    annotate(panel.notes.filter((_, j) => i !== j))
                  }
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="box settings">
          <small>
            <i />
            Export
          </small>
          <label>
            Format
            <select
              value={format}
              onChange={(e) =>
                update({ format: e.target.value as Pattern["format"] })
              }
            >
              {["Tiled PDF", "Full-size PDF", "SVG", "DXF", "CSV"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <details open={!guided}>
            <summary>Paper, margins & file name</summary>
            {print && !full && (
              <>
                <label>
                  Paper
                  <select
                    value={s.paper}
                    onChange={(e) =>
                      update({ paper: e.target.value as Pattern["paper"] })
                    }
                  >
                    {Object.keys(sheets).map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                {s.paper === "Custom" && (
                  <>
                    {number("Paper width", "width", true)}
                    {number("Paper height", "height", true)}
                  </>
                )}
                <label>
                  Orientation
                  <select
                    value={Number(s.wide)}
                    onChange={(e) => update({ wide: !!+e.target.value })}
                  >
                    <option value={0}>Portrait</option>
                    <option value={1}>Landscape</option>
                  </select>
                </label>
                {number("Overlap (mm)", "overlap", true)}
              </>
            )}
            {print && (
              <>
                {number("Margin (mm)", "margin", true)}
                {!full && toggle("Overview page", "overview")}
                {toggle("Registration marks", "marks")}
                {toggle("50 mm calibration", "calibration")}
                {!full && toggle("Page numbers", "numbers")}
              </>
            )}
            <label>
              File name
              <input
                maxLength={60}
                value={s.file}
                onChange={(e) => update({ file: e.target.value })}
              />
            </label>
          </details>
          {layout && (
            <div className="pageinfo">
              <h3>
                {layout.pages} {layout.pages === 1 ? "page" : "pages"}
              </h3>
              {layout.cols} × {layout.rows} tiles{" "}
              {layout.overview && "+ overview"}
              <br />
              {+layout.width.toFixed(2)} × {+layout.height.toFixed(2)} mm
            </div>
          )}
          {print && (
            <p>
              Print at actual size / 100%. Disable scaling and check calibration
              before use.
            </p>
          )}
          {format === "DXF" && (
            <p>
              Millimetres · LINE, CIRCLE and TEXT. Verify scale in your CAD
              application.
            </p>
          )}
          {busy ? (
            <button type="button" onClick={() => job.current?.abort()}>
              Cancel export
            </button>
          ) : (
            <button
              type="button"
              className="pink"
              disabled={!!problem || old}
              onClick={download}
            >
              <Download />
              Export {print ? "PDF" : format}
            </button>
          )}
          <p>
            Selected panel only. Settings save locally. Import plain SVG
            polygons with matching mm dimensions and viewBox.
          </p>
        </div>
      </div>
    </div>
  );
}
