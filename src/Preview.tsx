import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Ruler, Palette } from "lucide-react";
import type { Inputs } from "./models";
import { Canopy } from "./Canopy";
import { palette, previewShape } from "./canopyShape";
import { outline, supported } from "./projection";
import type { mount, View } from "./canopyScene";
import "./preview.css";

export function Preview({
  v,
  patch,
  stale,
}: {
  v: Inputs;
  patch: (p: Partial<Inputs>) => void;
  stale: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<ReturnType<typeof mount> | null>(null);
  const [state, set] = useState<"loading" | "ready" | "static">("loading");
  const [panel, pick] = useState(0),
    [colors, paint] = useState(false),
    [dims, measure] = useState(false);
  const shape = previewShape(v, stale);
  const active = Math.min(panel, shape.gores - 1);
  const label =
    v.model === "cruciform" || v.model === "flat" ? "Sector" : "Gore";
  const meta = outline(v.model);
  const enabled = supported(v.model);
  const data = JSON.stringify(shape);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const fail = () => {
      if (!cancelled) set("static");
    };
    set("loading");
    import("./canopyScene")
      .then((module) => {
        if (cancelled || !canvas.current) return;
        scene.current = module.mount(
          canvas.current,
          (i) => {
            pick(i);
            paint(true);
          },
          fail,
        );
        set("ready");
      })
      .catch(fail);
    return () => {
      cancelled = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, [enabled]);
  useEffect(() => {
    if (state !== "ready") return;
    try {
      scene.current?.update(JSON.parse(data));
    } catch {
      set("static");
    }
  }, [data, state]);
  if (!enabled) return <Canopy model={v.model} />;
  const ready = state === "ready";
  const m = (n?: number) =>
    n === undefined ? "—" : Number(n.toPrecision(4)) + " m";
  const opening =
    shape.span && shape.opening ? shape.span * shape.opening : undefined;
  const holeLabel =
    !opening && v.spill === "percent" && !shape.invalid
      ? v.opening + "%"
      : m(opening);
  const rows = [
    [meta.primary, m(shape.span)],
    ...(meta.secondary ? [[meta.secondary, m(shape.secondary)]] : []),
    ...(v.spill ? [["Spill hole", holeLabel]] : []),
    ["Line length", m(shape.lineLength)],
    [label + "s", v.gores ?? "Illustrative"],
    ["Lines", v.lines ?? "Illustrative"],
  ];
  function color(hex: string) {
    patch({ colors: { ...v.colors, [active]: hex } });
  }
  return (
    <div className="live">
      <div className="viewport">
        <canvas
          hidden={!ready}
          ref={canvas}
          tabIndex={0}
          aria-label="3D canopy. Drag or use arrow keys to rotate. Use plus and minus to zoom."
          onKeyDown={(e) => {
            const t = scene.current;
            if (!t) return;
            switch (e.key) {
              case "ArrowLeft":
                t.rotate(-0.18, 0);
                break;
              case "ArrowRight":
                t.rotate(0.18, 0);
                break;
              case "ArrowDown":
                t.rotate(0, 0.18);
                break;
              case "ArrowUp":
                t.rotate(0, -0.18);
                break;
              case "+":
              case "=":
                t.zoom(1.2);
                break;
              case "-":
                t.zoom(1 / 1.2);
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
        />
        {!ready && <Canopy model={v.model} />}
        {dims && (
          <div className="dim-labels">
            <span>
              {shape.span
                ? "↔ " + meta.primary + " · " + m(shape.span)
                : "Illustrative scale"}
            </span>
            {holeLabel !== "—" && <span>Ø {holeLabel}</span>}
            {shape.lineLength && <span>Lines · {m(shape.lineLength)}</span>}
          </div>
        )}
      </div>
      {ready ? (
        <div className="presets">
          {(["Top", "Front", "Side"] as View[]).map((view) => (
            <button
              type="button"
              key={view}
              onClick={() => scene.current?.view(view)}
            >
              {view}
            </button>
          ))}
          <button
            type="button"
            aria-label="Fit canopy"
            onClick={() => scene.current?.view("Orbit")}
          >
            <RotateCcw />
          </button>
          <button
            type="button"
            aria-label="Zoom canopy out"
            onClick={() => scene.current?.zoom(0.8)}
          >
            <Minus />
          </button>
          <button
            type="button"
            aria-label="Zoom canopy in"
            onClick={() => scene.current?.zoom(1.25)}
          >
            <Plus />
          </button>
        </div>
      ) : (
        <p role="status">
          {state === "loading"
            ? "Loading 3D…"
            : "Static illustration · 3D unavailable"}
        </p>
      )}
      <div className="presets">
        <button
          type="button"
          aria-expanded={colors}
          onClick={() => paint(!colors)}
        >
          <Palette />
          Colours
        </button>
        <button
          type="button"
          aria-expanded={dims}
          onClick={() => measure(!dims)}
        >
          <Ruler />
          Dimensions
        </button>
      </div>
      {colors && (
        <div className="paint">
          <label>
            {label}
            <select
              aria-label={label + " colour index"}
              value={active}
              onChange={(e) => pick(+e.target.value)}
            >
              {shape.colors.map((_, i) => (
                <option key={String(i)} value={i}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <div className="swatches">
            {palette.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={"Apply " + hex}
                aria-pressed={shape.colors[active] === hex}
                style={{ background: hex }}
                onClick={() => color(hex)}
              />
            ))}
            <input
              type="color"
              aria-label="Custom colour"
              value={shape.colors[active]}
              onChange={(e) => color(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="text"
            onClick={() => patch({ colors: undefined })}
          >
            Reset colours
          </button>
        </div>
      )}
      {dims && (
        <table>
          <caption>Recorded and projected dimensions</caption>
          <tbody>
            {rows.map(([name, value]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {shape.invalid && (
        <p>Opening or outline incomplete. Showing an illustrative profile.</p>
      )}
      {shape.assumed && (
        <p>Example proportions · enter both dimensions or a ratio.</p>
      )}
      {shape.limited && <p>Display limited to 96 gores and 128 lines.</p>}
      {dims && (
        <p>
          Illustrative curvature.{" "}
          {shape.scaled
            ? "Line length scaled to circular span."
            : "Line routing and drop are illustrative."}{" "}
          No cutting dimensions.
        </p>
      )}
    </div>
  );
}
