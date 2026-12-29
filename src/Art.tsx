export function Art() {
  const ribs = [-135, -119, -84, -31, 31, 84, 119, 135];
  const y = (x: number) => -22 * (x / 135) ** 2;
  const seam = (x: number) =>
    `C${x * 1.08} -91 ${x * 0.51} -126 ${x * 0.094} -126`;
  return (
    <svg
      className="art"
      aria-hidden
      viewBox="0 0 460 330"
      fill="none"
      stroke="#151213"
      strokeWidth="1.6"
    >
      <defs>
        <pattern id="h" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4L4 0" strokeWidth=".7" />
        </pattern>
      </defs>
      <g strokeWidth="1" opacity=".6">
        {[40, 420].flatMap((x) =>
          [36, 294].map((y) => (
            <path key={x + "," + y} d={`M${x - 6} ${y}h12m-6 -6v12`} />
          )),
        )}
        <circle cx="233" cy="162" r="143" strokeDasharray="4 5" />
        <path strokeDasharray="8 5 2 5" d="M20 137H444M233 0V330" />
      </g>
      <g transform="translate(244 153) rotate(17)" strokeLinejoin="round">
        <path
          strokeDasharray="5 4"
          strokeWidth=".85"
          d="M0 -180V215M-165 -20H165"
        />
        <path fill="#171416" d="M-135 -22Q0 -74 135 -22 Q0 30 -135 -22" />
        {ribs.map((x) => (
          <path
            key={x}
            strokeWidth="1.15"
            d={`M${x} ${y(x)}L${x * 0.026} 123L${x * 0.83} -32`}
          />
        ))}
        {ribs.slice(1).map((x, i) => {
          const a = ribs[i];
          const d = `M${x} ${y(x)} ${seam(x)} H${a * 0.094} C${a * 0.51} -126 ${a * 1.08} -91 ${a} ${y(a)} Q${(x + a) / 2} ${(y(x) + y(a)) / 2 - 15} ${x} ${y(x)}Z`;
          return (
            <g key={x}>
              <path d={d} fill={i % 2 ? "#fc1e89" : "#fffaf2"} />
              <path
                d={`M${a} ${y(a)} ${seam(a)} C${a * 0.51 + 7} -115 ${a * 1.08 + 9} -80 ${a + 5} ${y(a) - 3}Z`}
                fill="url(#h)"
                stroke="none"
              />
              <path
                strokeWidth=".8"
                strokeDasharray="3 2"
                d={`M${x - 3} ${y(x) - 3} ${seam(x - 3)}`}
              />
            </g>
          );
        })}
        <ellipse cy="-126" rx="13" ry="3" fill="black" />
        <path d="M-4 120H4L3 130H-3Z" fill="black" />
        <rect
          x="-10"
          y="130"
          rx="3"
          width="20"
          height="26"
          fill="#f9e23e"
          strokeWidth="2"
        />
        <path d="M-6 130v26M6 130v26M-10 136h20m-20 14h20" />
      </g>
      <g fill="#151213" stroke="none" fontSize="10" fontFamily="monospace">
        <text x="330" y="273">
          FIG. 01
        </text>
        <path
          d="M326 270h-41l-45 -45"
          fill="none"
          stroke="#151213"
          strokeWidth="1"
        />
        <circle cx="240" cy="225" r="3" />
      </g>
    </svg>
  );
}
