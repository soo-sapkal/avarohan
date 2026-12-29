import { Sheet } from "./Sheet";
import { useRef, useState } from "react";
import {
  Minus,
  Plus,
  Maximize,
  Hand,
  Ruler,
  Type,
  Grid2X2,
  Layers,
} from "lucide-react";
import type { Drawing, Point, plan } from "./pattern";
import { dashed } from "./patternFiles";
export function Board({
  d,
  layout,
  add,
}: {
  d: Drawing;
  layout?: ReturnType<typeof plan>;
  add: (p: Point) => void;
}) {
  const [zoom, z] = useState(1),
    [pan, move] = useState<Point>([0, 0]),
    [mode, tool] = useState("Pan"),
    [grid, g] = useState(true),
    [tiles, t] = useState(true),
    [start, a] = useState<Point>(),
    [end, b] = useState<Point>(),
    [pos, locate] = useState<Point>();
  const [three, view] = useState(false);
  const drag = useRef<Point | undefined>(undefined);
  const w =
      tiles && layout
        ? Math.min(
            d.width * 1.5,
            layout.w + (layout.cols - 1) * (layout.w - layout.o),
          )
        : d.width,
    h =
      tiles && layout
        ? Math.min(
            d.height * 1.5,
            layout.h + (layout.rows - 1) * (layout.h - layout.o),
          )
        : d.height;
  const vw = (w * 1.25) / zoom,
    vh = (h * 1.25) / zoom,
    X = (w - vw) / 2 + pan[0],
    Y = (h - vh) / 2 + pan[1];
  const u = Math.max(vw, vh) / 540;
  const pitch = 10 ** Math.ceil(Math.log10(10 * u));
  function coords(e: React.PointerEvent<SVGSVGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    return [p.x, p.y];
  }
  function scale(f: number) {
    z(Math.max(0.25, Math.min(32, zoom * f)));
  }
  return (
    <div className="board">
      <div className="actions">
        <button
          type="button"
          aria-label="3D sheet"
          aria-pressed={three}
          onClick={() => view(!three)}
        >
          {three ? "2D" : "3D"}
        </button>
        {!three && (
          <>
            {(
              [
                ["Pan", Hand],
                ["Measure", Ruler],
                ["Add note", Type],
              ] as const
            ).map(([name, I]) => (
              <button
                type="button"
                key={name}
                aria-label={name}
                title={name}
                aria-pressed={mode === name}
                onClick={() => {
                  tool(name);
                  a(undefined);
                  b(undefined);
                }}
              >
                <I />
              </button>
            ))}
            <button
              type="button"
              title="Grid"
              aria-label="Grid"
              aria-pressed={grid}
              onClick={() => g(!grid)}
            >
              <Grid2X2 />
            </button>
            <button
              type="button"
              title="Tile boundaries"
              aria-label="Tile boundaries"
              aria-pressed={tiles}
              onClick={() => t(!tiles)}
            >
              <Layers />
            </button>
          </>
        )}
      </div>
      {three ? (
        <Sheet d={d} />
      ) : (
        <>
          <svg
            className="canvas"
            role="img"
            aria-label="Millimetre pattern preview"
            viewBox={[X, Y, vw, vh].join(" ")}
            style={{ cursor: mode === "Pan" ? "grab" : "crosshair" }}
            onPointerDown={(e) => {
              const pt = coords(e);
              if (mode === "Add note") {
                add([Math.round(pt[0] - d.offset), Math.round(pt[1] - 2)]);
                return;
              }
              if (mode === "Measure") {
                if (!start || end) {
                  a(pt);
                  b(undefined);
                } else b(pt);
                return;
              }
              drag.current = pt;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const pt = coords(e);
              locate(pt);
              if (drag.current)
                move([
                  pan[0] + drag.current[0] - pt[0],
                  pan[1] + drag.current[1] - pt[1],
                ]);
            }}
            onLostPointerCapture={() => (drag.current = undefined)}
            onPointerUp={() => (drag.current = undefined)}
          >
            <defs>
              <pattern
                id="graph"
                width={pitch}
                height={pitch}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M0 ${pitch}V0H${pitch}`}
                  fill="none"
                  stroke="#b2afaa"
                  strokeWidth={u}
                />
              </pattern>
            </defs>
            {grid && (
              <rect
                x={X - vw * 5}
                y={Y - vh * 5}
                width={vw * 11}
                height={vh * 11}
                fill="url(#graph)"
              />
            )}
            {tiles &&
              layout?.tiles.map((tile) => (
                <g key={tile.id}>
                  <rect
                    x={tile.x}
                    y={tile.y}
                    width={layout.w}
                    height={layout.h}
                    stroke="#918587"
                    fill="#ffffff77"
                    strokeDasharray={4 * u}
                    strokeWidth={u}
                  />
                  <text
                    x={tile.x + 4 * u}
                    y={tile.y + 14 * u}
                    fontSize={10 * u}
                    fill="#725d65"
                  >
                    {tile.id}
                  </text>
                </g>
              ))}
            {d.marks.map((m, i) => {
              const [x, y] = m.points[0],
                style = {
                  stroke: m.layer === "Cut" ? "#e50070" : "#151213",
                  strokeWidth: Math.max(0.3, 1.6 * u),
                  strokeDasharray: dashed(m) ? "4 2" : undefined,
                  fill: m.layer === "Cut" ? "#fc1e8918" : "none",
                };
              return m.text ? (
                <text key={i} x={x} y={y} fontFamily="monospace" fontSize={3.5}>
                  {m.text}
                </text>
              ) : m.radius ? (
                <circle key={i} cx={x} cy={y} r={m.radius} {...style} />
              ) : m.closed ? (
                <polygon key={i} points={m.points.join(" ")} {...style} />
              ) : (
                <polyline key={i} points={m.points.join(" ")} {...style} />
              );
            })}
            {start && (
              <g stroke="#db126c" strokeWidth={2 * u}>
                <circle cx={start[0]} cy={start[1]} r={3 * u} />
                <line
                  x1={start[0]}
                  y1={start[1]}
                  x2={(end ?? pos)?.[0]}
                  y2={(end ?? pos)?.[1]}
                />
              </g>
            )}
          </svg>
          <div className="zoom actions">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => scale(0.8)}
            >
              <Minus />
            </button>
            {Math.round(zoom * 100)}%
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => scale(1.25)}
            >
              <Plus />
            </button>
            <button
              type="button"
              aria-label="Fit drawing"
              onClick={() => {
                z(1);
                move([0, 0]);
              }}
            >
              <Maximize />
            </button>
          </div>
          <div className="readout">
            {mode === "Measure"
              ? start && end
                ? Math.hypot(start[0] - end[0], start[1] - end[1]).toFixed(2) +
                  " mm"
                : "Select two points"
              : mode === "Add note"
                ? "Click inside the pattern to label"
                : pos
                  ? "X " +
                    (pos[0] - d.offset).toFixed(1) +
                    " · Y " +
                    (pos[1] - 2).toFixed(1) +
                    " mm"
                  : "Drag to pan"}
            {grid && " · Grid " + pitch + " mm"}
          </div>
        </>
      )}
    </div>
  );
}
