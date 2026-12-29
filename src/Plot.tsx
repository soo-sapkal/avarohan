import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { reduceSeries, type Sample } from "./telemetry";
import { downloadFile } from "./operations";
type Trace = { name: string; points: Sample[] };
export function Plot({ traces, label }: { traces: Trace[]; label: string }) {
  const chart = useRef<SVGSVGElement>(null);
  const [cursor, hover] = useState<number>();
  const values = traces.flatMap((t) => t.points.filter((r) => r.y !== null));
  if (!values.length) return <p>No measurements in this time range.</p>;
  const min = Math.min(...values.map((r) => r.t)),
    max = Math.max(...values.map((r) => r.t));
  const low = Math.min(...values.map((r) => r.y!)),
    high = Math.max(...values.map((r) => r.y!));
  const x = (n: number) =>
    110 + 650 * (max === min ? 0.5 : (n - min) / (max - min));
  const y = (n: number) =>
    300 - 245 * (high === low ? 0.5 : (n - low) / (high - low));
  const fmt = (n: number) => Number(n.toPrecision(5));
  function line(rows: Sample[]) {
    let gap = true;
    return reduceSeries(rows)
      .map((r) => {
        if (r.y === null) {
          gap = true;
          return "";
        }
        const cmd = gap ? "M" : "L";
        gap = false;
        return (
          cmd +
          x(r.t).toFixed(3) +
          " " +
          y(r.y).toFixed(3) +
          (cmd === "M" ? "l0 0" : "")
        );
      })
      .join(" ");
  }
  return (
    <div className="box chart">
      <div className="row">
        <h3>{label}</h3>
        <button
          type="button"
          onClick={() => {
            const copy = chart.current!.cloneNode(true) as SVGSVGElement;
            copy.querySelector(".cursor")?.remove();
            downloadFile(
              "flight.svg",
              new XMLSerializer().serializeToString(copy),
              "image/svg+xml",
            );
          }}
        >
          <Download />
          Figure SVG
        </button>
      </div>
      <svg
        ref={chart}
        role="img"
        aria-label={
          label +
          ", " +
          fmt(low) +
          " to " +
          fmt(high) +
          " over " +
          fmt(min) +
          " to " +
          fmt(max) +
          " seconds"
        }
        viewBox="0 0 820 370"
        width="820"
        height="370"
        onPointerLeave={() => hover(undefined)}
        onPointerMove={(e) => {
          const px = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          ).x;
          hover(min + Math.max(0, Math.min(1, (px - 110) / 650)) * (max - min));
        }}
      >
        <rect width="820" height="370" fill="white" />
        <g fontFamily="monospace" fontSize="13">
          <text x="12" y="23">
            {label.slice(0, 34)}
          </text>
          {traces.map((t, i) => (
            <g key={i}>
              <path
                d={"M" + (330 + i * 240) + " 18h28"}
                stroke={i ? "#db116f" : "#151213"}
                strokeDasharray={i ? "6 3" : undefined}
                strokeWidth="3"
              />
              <text x={365 + i * 240} y="23">
                {t.name.slice(0, 23)}
              </text>
            </g>
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              <path
                stroke="#dedbd6"
                d={
                  "M110 " +
                  (300 - i * 49) +
                  "h650 M" +
                  (110 + i * 130) +
                  " 55v245"
                }
              />
              {(low !== high || i === 0) && (
                <text
                  x="101"
                  y={low === high ? 180 : 304 - i * 49}
                  textAnchor="end"
                >
                  {fmt(low + ((high - low) * i) / 5)}
                </text>
              )}
              {(min !== max || i === 0) && (
                <text
                  x={min === max ? 435 : 110 + i * 130}
                  y="325"
                  textAnchor="middle"
                >
                  {fmt(min + ((max - min) * i) / 5)}
                </text>
              )}
            </g>
          ))}
          <text x="435" y="355" textAnchor="middle">
            Aligned time (s)
          </text>
        </g>
        {traces.map((t, i) => (
          <path
            key={i}
            d={line(t.points)}
            stroke={i ? "#db116f" : "#151213"}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={i ? "7 4" : undefined}
            fill="none"
          />
        ))}
        {cursor !== undefined && (
          <path
            className="cursor"
            stroke="#777"
            d={"M" + x(cursor) + " 55v245"}
          />
        )}
      </svg>
      {traces.map((t, i) => {
        const point =
          cursor === undefined
            ? undefined
            : t.points.reduce<Sample | undefined>(
                (p, r) =>
                  !p || Math.abs(r.t - cursor) < Math.abs(p.t - cursor) ? r : p,
                undefined,
              );
        return (
          <p key={i}>
            <b>{t.name}</b> · {t.points.length} rows{" "}
            {point
              ? " · " + fmt(point.t) + " s → " + (point.y ?? "Missing")
              : ""}
          </p>
        );
      })}
    </div>
  );
}
