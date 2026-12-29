import type { Model } from "./models";
const pink = "#fc1e89";
const ribs = [-105, -86, -52, -18, 18, 52, 86, 105];
export function Canopy({ model }: { model: Model }) {
  const h = model === "elliptical" ? 61 : model === "flat" ? 33 : 95;
  return (
    <svg
      aria-hidden="true"
      className="canopy"
      viewBox="-145 -138 290 316"
      stroke="#151213"
      strokeWidth="1.6"
      fill="none"
      strokeLinejoin="round"
    >
      <g strokeWidth=".7" opacity=".6" strokeDasharray="4 4">
        <circle r="123" cy="12" />
        <path d="M-140 0H140M0 -130V172" />
      </g>
      {model === "cruciform" ? (
        <g transform="translate(0 12) rotate(12)">
          <path
            fill={pink}
            d="M-35 -110H35V-35H110V35H35V110H-35V35H-110V-35H-35Z"
          />
          <path fill="#fffaf1" d="M-35 -35H35V35H-35Z" />
          <path
            strokeDasharray="3 3"
            d="M-18 -110V110M18 -110V110M-110 -18H110M-110 18H110"
          />
        </g>
      ) : (
        <>
          {ribs.map((x) => (
            <path
              key={x}
              strokeWidth="1"
              d={`M${x} 0L${x * 0.04} 124L${x * 0.8} 0`}
            />
          ))}
          <path d="M-5 120H5V130H-5Z" fill="#151213" />
          <rect x="-10" y="130" width="20" height="26" rx="3" fill="#f9e23e" />
          <path d="M-6 130v26M6 130v26M-10 138h20M-10 150h20" />
          {model === "parafoil" ? (
            Array.from({ length: 9 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${(i - 4) * 24} ${-35 + 2 * (i - 4) ** 2})`}
              >
                <path
                  fill={i % 2 ? "#fffaf1" : pink}
                  d="M-12 0V-43Q0 -56 12 -43V0Q0 6 -12 0Z"
                />
                <ellipse cy="-37" rx="8" ry="5" fill="#151213" />
                <path d="M0 0 L0 35" />
              </g>
            ))
          ) : model === "toroidal" ? (
            <g>
              <ellipse cy="-29" rx="110" ry="55" fill={pink} />
              <ellipse cy="-29" rx="45" ry="20" fill="#f1dfe6" />
              {ribs.map((x) => (
                <path
                  key={x}
                  d={`M${x * 0.4} -16Q${x * 0.9} 19 ${x} ${24 - (x * x) / 280}`}
                />
              ))}
            </g>
          ) : model === "ringSlot" || model === "ribbon" ? (
            <g>
              {ribs.map((x) => (
                <path key={x} d={`M${x} 0 Q${x} -90 0 -90`} />
              ))}
              {Array.from({ length: model === "ribbon" ? 12 : 5 }, (_, i) => {
                const step = model === "ribbon" ? 7.5 : 18,
                  y = -i * step,
                  w = (n: number) => 105 * Math.sqrt(1 - (n / 94) ** 2);
                const t = y - step * 0.74;
                return (
                  <path
                    key={i}
                    fill={i % 2 ? "#fffaf1" : pink}
                    d={`M${-w(y)} ${y}L${-w(t)} ${t}H${w(t)}L${w(y)} ${y}Z`}
                  />
                );
              })}
            </g>
          ) : (
            <g>
              {ribs.slice(1).map((x, i) => {
                const a = ribs[i];
                return (
                  <path
                    key={x}
                    fill={i % 2 ? pink : "#fffaf1"}
                    d={
                      model === "conical"
                        ? `M${a} 0L0 -95L${x} 0Z`
                        : `M${a} 0 C${a} ${-h * 0.64} ${a * 0.5} ${-h} 0 ${-h} C${x * 0.5} ${-h} ${x} ${-h * 0.64} ${x} 0 Q${(x + a) / 2} -12 ${a} 0Z`
                    }
                  />
                );
              })}
            </g>
          )}
        </>
      )}
    </svg>
  );
}
