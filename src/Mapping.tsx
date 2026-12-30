import { metric, displayUnit, convert, choices, type Units } from "./project";
import Papa from "papaparse";
import { useState } from "react";
const keys = ["Expected apogee", "Descent rate", "Rocket mass", "Length"];
export function Mapping({
  expanded,
  units,
  apply,
}: {
  expanded?: boolean;
  units: Units;
  apply?: (data: Record<string, string>, notes: string) => void;
}) {
  const [source, setSource] = useState<Units>(metric);
  const [rows, set] = useState<string[][]>([]),
    [file, name] = useState(""),
    [header, h] = useState(0),
    [row, r] = useState(1),
    [cols, map] = useState<number[]>([]),
    [msg, notify] = useState("");
  const values = keys.map((_, i) => rows[row]?.[cols[i]]?.trim());
  return (
    <details open={expanded}>
      <summary>Map simulation CSV · OpenRocket / RocketPy</summary>
      <p>
        Choose a summary or flight data row. Choose source units for rocket mass
        and length. Apogee uses metres and descent uses positive m/s. Only
        mapped values are copied. No automatic peak or descent detection.
      </p>
      <input
        aria-label="Simulation CSV"
        type="file"
        accept=".csv,.txt"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          set([]);
          setSource(metric);
          map([]);
          h(0);
          r(1);
          notify("");
          if (!f) return;
          if (f.size > 2000000) {
            notify("Choose a CSV under 2 MB.");
            return;
          }
          try {
            const data = Papa.parse<string[]>(await f.text(), {
              skipEmptyLines: "greedy",
              delimiter: ",",
            });
            if (
              data.errors.length ||
              data.data.length < 2 ||
              data.data.some((a) => a.length > 100) ||
              data.data.length > 50000
            )
              throw Error();
            name(f.name);
            set(data.data);
          } catch {
            notify(
              "Choose a valid comma-separated file with headers and data, up to 100 columns and 50,000 rows.",
            );
          }
        }}
      />
      {rows.length > 0 && (
        <>
          <label>
            Header row
            <input
              type="number"
              min="1"
              max={rows.length - 1}
              value={header + 1}
              onChange={(e) => {
                h(+e.target.value - 1);
                map([]);
              }}
            />
          </label>
          <label>
            Data row
            <input
              type="number"
              min="1"
              max={rows.length}
              value={row + 1}
              onChange={(e) => r(+e.target.value - 1)}
            />
          </label>
          <div className="actions">
            {(["mass", "length"] as const).map((kind) => (
              <label key={kind}>
                CSV {kind} unit
                <select
                  value={source[kind]}
                  onChange={(e) =>
                    setSource({ ...source, [kind]: e.target.value })
                  }
                >
                  {choices[kind].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {keys.map((k, i) => (
            <label key={k}>
              {k} · {values[i] || "—"}
              <select
                aria-label={"Map " + k}
                value={cols[i] ?? -1}
                onChange={(e) => {
                  const next = cols.slice();
                  next[i] = +e.target.value;
                  map(next);
                }}
              >
                <option value="-1">Skip</option>
                {rows[header]?.map((c, j) => (
                  <option key={j} value={j}>
                    {j + 1}. {c.slice(0, 90)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button
            type="button"
            onClick={(e) => {
              const form = e.currentTarget.form!;
              const picked = keys.map((_, i) => i).filter((i) => cols[i] >= 0);
              if (
                !picked.length ||
                !rows[header] ||
                row <= header ||
                picked.some(
                  (i) =>
                    !values[i] ||
                    !Number.isFinite(Number(values[i]) * 1000) ||
                    Number(values[i]) <= 0,
                )
              ) {
                notify("Map positive values from a row after the header.");
                return;
              }
              const notes = form.elements.namedItem(
                "source",
              ) as HTMLTextAreaElement;
              const record = [
                notes.value,
                file +
                  " · row " +
                  (row + 1) +
                  " · " +
                  picked
                    .map(
                      (i) =>
                        keys[i] +
                        " ← " +
                        rows[header][cols[i]] +
                        " " +
                        values[i] +
                        " " +
                        displayUnit(keys[i], source),
                    )
                    .join(", "),
              ]
                .filter(Boolean)
                .join("\n");
              if (record.length > 4000) {
                notify("Shorten the source notes first.");
                return;
              }
              const mapped: Record<string, string> = {};
              for (const i of picked) {
                const el = form.elements.namedItem(keys[i]) as HTMLInputElement;
                mapped[keys[i]] = String(
                  convert(
                    Number(values[i]),
                    displayUnit(keys[i], source),
                    displayUnit(keys[i], units),
                  ),
                );
                if (!apply) {
                  el.value = mapped[keys[i]];
                  el.setCustomValidity("");
                }
              }
              if (apply) apply(mapped, record);
              else notes.value = record;
              notify("Mapped. Review the fields before saving.");
            }}
          >
            Apply selected values
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </details>
  );
}
