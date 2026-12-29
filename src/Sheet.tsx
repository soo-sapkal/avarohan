import { useState, useRef } from "react";
import type { Drawing, Point } from "./pattern";
import { dashed } from "./patternFiles";

// Model-space rotations around the centre of a planar sheet, then perspective projection.
export function Sheet({ d }: { d: Drawing }) {
  const [yaw, turn] = useState(-24),
    [pitch, tilt] = useState(46);
  const drag = useRef<number[] | undefined>(undefined);
  const size = Math.hypot(d.width, d.height);
  const a = (yaw * Math.PI) / 180,
    b = (pitch * Math.PI) / 180;
  function project([x, y]: Point) {
    const u = (x - d.width / 2) / size,
      v = (y - d.height / 2) / size;
    const X = u * Math.cos(a) - v * Math.sin(a),
      Y = u * Math.sin(a) + v * Math.cos(a);
    const f = 430 / (1 - (Y * Math.sin(b)) / 2);
    return [X * f, Y * Math.cos(b) * f];
  }
  return (
    <>
      <svg
        role="img"
        aria-label="3D flat sheet inspection"
        viewBox="-300 -300 600 600"
        className="canvas sheet"
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY, yaw, pitch];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            const [x, y, u, v] = drag.current;
            turn((u + e.clientX - x) % 360);
            tilt(Math.max(-85, Math.min(85, v + e.clientY - y)));
          }
        }}
        onLostPointerCapture={() => (drag.current = undefined)}
      >
        {Array.from({ length: 17 }, (_, i) => ((i - 8) * size) / 12).map(
          (k) => (
            <path
              key={k}
              stroke="#d3c6ca"
              fill="none"
              d={[
                [k, -size * 0.65],
                [k, size * 0.65],
                [-size * 0.65, k],
                [size * 0.65, k],
              ]
                .map(
                  ([u, v], j) =>
                    (j % 2 ? "L" : "M") +
                    project([u + d.width / 2, v + d.height / 2]).join(" "),
                )
                .join(" ")}
            />
          ),
        )}
        {[...d.marks]
          .sort((m, n) => Number(n.layer === "Cut") - Number(m.layer === "Cut"))
          .map((m, i) => {
            const [x, y] = m.points[0];
            if (m.text) {
              const [u, v] = project([x, y]);
              return (
                <text key={i} x={u} y={v} fontSize={10}>
                  {m.text}
                </text>
              );
            }
            const points = m.radius
              ? Array.from({ length: 180 }, (_, j): Point => [
                  x + m.radius! * Math.cos((j * Math.PI) / 90),
                  y + m.radius! * Math.sin((j * Math.PI) / 90),
                ])
              : m.points;
            const fill = ["Cut", "Source"].includes(m.layer);
            return (
              <path
                key={i}
                d={
                  "M" +
                  points.map((p) => project(p).join(" ")).join(" L") +
                  (m.closed || m.radius ? "Z" : "")
                }
                fill={fill ? "#fbbcd8" : "none"}
                stroke={fill ? "#db126c" : "#151213"}
                strokeWidth={2}
                strokeDasharray={dashed(m) ? "6 4" : undefined}
              />
            );
          })}
      </svg>
      <div className="actions">
        <button
          type="button"
          aria-label="Rotate left"
          onClick={() => turn(yaw - 15)}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Rotate right"
          onClick={() => turn(yaw + 15)}
        >
          →
        </button>
        <button
          type="button"
          aria-label="Tilt up"
          onClick={() => tilt(Math.min(85, pitch + 10))}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Tilt down"
          onClick={() => tilt(Math.max(-85, pitch - 10))}
        >
          ↓
        </button>
      </div>
      <p className="readout">Drag to rotate · Flat sheet only</p>
    </>
  );
}
