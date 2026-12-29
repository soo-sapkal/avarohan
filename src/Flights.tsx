import { useState } from "react";
import { Activity, Upload, Download, Trash2 } from "lucide-react";
import {
  flight,
  kinds,
  parseCSV,
  samples,
  type Flight,
  type Channel,
} from "./telemetry";
import { downloadFile, tableCSV, type Operations } from "./operations";
import { Plot } from "./Plot";
export function Flights({
  o,
  commit,
}: {
  o: Operations;
  commit: (o: Operations) => boolean;
}) {
  const [data, load] = useState<ReturnType<typeof parseCSV>>(),
    [file, name] = useState(""),
    [header, setHeader] = useState(1),
    [raw, store] = useState(""),
    [error, warn] = useState(""),
    [id, select] = useState(""),
    [channel, choose] = useState(0),
    [other, compare] = useState(""),
    [start, from] = useState(""),
    [end, to] = useState("");
  const f = o.flights.find((x) => x.id === id) ?? o.flights[0],
    c = f?.channels[channel] ?? f?.channels[0];
  function pick(id: string) {
    select(id);
    choose(0);
    compare("");
    from("");
    to("");
    warn("");
  }
  function parse(text: string, n: number) {
    try {
      load(
        parseCSV(
          text
            .split(/\r?\n/)
            .slice(n - 1)
            .join("\n"),
        ),
      );
      warn("");
    } catch (e) {
      warn((e as Error).message);
      load(undefined);
    }
  }
  function update(flights: Flight[]) {
    try {
      warn("");
      return commit({ ...o, flights });
    } catch (e) {
      warn((e as Error).message);
      return false;
    }
  }
  function upload(form: HTMLFormElement) {
    if (!data) return;
    const fields = new FormData(form);
    const get = (key: string) => String(fields.get(key) ?? "").trim();
    const channels = data.headers.flatMap((_, column) =>
      get("kind" + column)
        ? [
            {
              column,
              kind: get("kind" + column),
              name: get("label" + column),
              unit: get("unit" + column),
            },
          ]
        : [],
    );
    if (!channels.length) {
      warn("Map at least one measurement and enter its unit.");
      return;
    }
    const next = flight.safeParse({
      ...data,
      id: crypto.randomUUID(),
      name: get("name"),
      file,
      source: get("source"),
      time: Number(get("time")),
      unit: get("unit"),
      basis: get("basis"),
      policy: get("policy"),
      offset: 0,
      channels,
    });
    if (!next.success) {
      warn(next.error.issues[0].message);
      return;
    }
    if (update([next.data, ...o.flights])) {
      pick(next.data.id);
      load(undefined);
      store("");
    }
  }
  const matches = o.flights
    .filter((t) => t !== f)
    .flatMap((t) =>
      t.channels
        .filter(
          (v) =>
            c &&
            v.unit === c.unit &&
            v.kind === c.kind &&
            (v.kind !== "Custom" || v.name === c.name),
        )
        .map((v) => ({ t, v, key: t.id + ":" + v.column })),
    );
  const pair = matches.find((x) => x.key === other);
  const valid = !(start && end && Number(start) > Number(end));
  function range(t: Flight, v: Channel) {
    return samples(
      t,
      v,
      start ? Number(start) : -Infinity,
      end ? Number(end) : Infinity,
    );
  }
  function alignment(t: Flight) {
    return (
      <form
        className="actions offset"
        key={t.id + t.offset}
        onSubmit={(e) => {
          e.preventDefault();
          const offset = Number(new FormData(e.currentTarget).get("offset"));
          update(o.flights.map((x) => (x.id === t.id ? { ...x, offset } : x)));
        }}
      >
        <label>
          {t.name} · {t.basis} · offset (s)
          <input
            name="offset"
            required
            type="number"
            step="any"
            min="-1000000000"
            max="1000000000"
            defaultValue={t.offset}
          />
        </label>
        <button type="submit">Apply offset</button>
      </form>
    );
  }
  return (
    <>
      <div className={f && !raw ? "strip compact" : "strip"}>
        <small>Local CSV import</small>
        <h2>{o.flights.length} datasets</h2>
        <p>
          Choose a comma-separated file with a time column. Map up to 12
          measurements. Maximum 1.2 MB and 30,000 rows.
        </p>
        <label className="filepick">
          <Upload />
          Choose CSV
          <input
            type="file"
            accept=".csv,.txt"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              store("");
              load(undefined);
              if (f.size > 1200000) {
                warn("Choose a file under 1.2 MB.");
                return;
              }
              try {
                const text = await f.text();
                store(text);
                name(f.name);
                setHeader(1);
                parse(text, 1);
              } catch {
                warn("Unable to read file.");
              }
            }}
          />
        </label>
        {raw && (
          <>
            <p>{file}</p>
            <label>
              Header line
              <input
                type="number"
                min="1"
                value={header || ""}
                onChange={(e) => {
                  const n = +e.target.value;
                  setHeader(n);
                  if (Number.isInteger(n) && n > 0) parse(raw, n);
                  else load(undefined);
                }}
              />
            </label>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {data && (
        <form
          className="box mapper"
          key={file + header}
          onSubmit={(e) => {
            e.preventDefault();
            upload(e.currentTarget);
          }}
        >
          <h3>Map {data.rows.length} rows</h3>
          <section>
            <label>
              Dataset name
              <input
                name="name"
                required
                maxLength={120}
                defaultValue={file.slice(0, 120)}
              />
            </label>
            <label>
              Source
              <input
                name="source"
                placeholder="RocketPy, OpenRocket or instrument"
                required
                maxLength={120}
              />
            </label>
            <label>
              Time basis
              <input
                name="basis"
                placeholder="Seconds since launch"
                required
                maxLength={120}
              />
            </label>
            <label>
              Time column
              <select name="time" required defaultValue="">
                <option value="">Select…</option>
                {data.headers.map((x, i) => (
                  <option value={i} key={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Time unit
              <select name="unit">
                <option>s</option>
                <option>ms</option>
              </select>
            </label>
            <label>
              Missing measurements
              <select name="policy">
                <option value="Gap">Leave gaps</option>
                <option value="Reject">Reject file</option>
              </select>
            </label>
          </section>
          {data.headers.map((x, i) => (
            <div key={i} className="mapline">
              <b>
                {x} · {data.rows[0][i]}
              </b>
              <select aria-label={"Map " + x} name={"kind" + i}>
                <option value="">Skip / time</option>
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <input
                aria-label={x + " label"}
                name={"label" + i}
                maxLength={120}
                defaultValue={x}
              />
              <input
                aria-label={x + " unit"}
                placeholder="Unit"
                name={"unit" + i}
                maxLength={120}
              />
            </div>
          ))}
          <div className="actions">
            <button type="submit" className="pink">
              Import dataset
            </button>
            <button
              type="button"
              onClick={() => {
                store("");
                load(undefined);
                warn("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {!f && !raw && (
        <div className="opempty">
          <Activity />
          <h2>No flight data yet</h2>
          <p>
            Import simulation or telemetry data to compare measurements over
            time.
          </p>
        </div>
      )}
      {f && c && (
        <>
          <div className="actions filters">
            <label>
              Dataset
              <select value={f.id} onChange={(e) => pick(e.target.value)}>
                {o.flights.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Channel
              <select
                value={channel}
                onChange={(e) => {
                  choose(+e.target.value);
                  compare("");
                }}
              >
                {f.channels.map((m, i) => (
                  <option key={i} value={i}>
                    {m.name} ({m.unit})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Compare with
              <select value={other} onChange={(e) => compare(e.target.value)}>
                <option value="">Matching units only</option>
                {matches.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.t.name} · {m.v.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              aria-label="Delete dataset"
              onClick={() => {
                if (
                  confirm("Delete " + f.name + " and its raw rows?") &&
                  update(o.flights.filter((t) => t !== f))
                )
                  pick("");
              }}
            >
              <Trash2 />
            </button>
          </div>
          <p>
            {f.source} · {f.file} · {f.rows.length} rows · {f.unit} ·{" "}
            {f.policy === "Gap" ? "Gaps preserved" : "Complete measurements"}
          </p>
          <details className="alignment">
            <summary>
              Time alignment · {f.basis} ({f.offset} s)
              {pair && " / " + pair.t.basis + " (" + pair.t.offset + " s)"}
            </summary>
            <p>
              Offsets are added to source time after conversion to seconds.
              Check both time bases before comparing.
            </p>
            {alignment(f)}
            {pair && alignment(pair.t)}
          </details>
          {valid ? (
            <Plot
              label={c.name + " (" + c.unit + ")"}
              traces={[
                { name: f.name, points: range(f, c) },
                ...(pair
                  ? [{ name: pair.t.name, points: range(pair.t, pair.v) }]
                  : []),
              ]}
            />
          ) : (
            <p role="alert">End time must follow start time.</p>
          )}
          <div className="actions filters">
            <label>
              From (s)
              <input
                type="number"
                step="any"
                value={start}
                onChange={(e) => from(e.target.value)}
              />
            </label>
            <label>
              To (s)
              <input
                type="number"
                step="any"
                value={end}
                onChange={(e) => to(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={!valid}
              onClick={() =>
                downloadFile(
                  "filtered.csv",
                  tableCSV([f.headers, ...range(f, c).map((x) => f.rows[x.i])]),
                )
              }
            >
              <Download />
              Filtered CSV
            </button>
          </div>
          <p>
            Time filters include both endpoints. CSV exports all original
            columns of the primary dataset in source units. Only plotted lines
            are reduced for display.
          </p>
        </>
      )}
    </>
  );
}
