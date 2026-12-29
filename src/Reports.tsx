import { useEffect, useRef, useState } from "react";
import { Download, FileText, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { reports, buildReport, type Report } from "./report";
import type { Project } from "./project";
import "./reports.css";
const routes = {
  recovery: "/rocket",
  parachute: "/design",
  manufacturing: "/patterns",
  bom: "/bom",
  fmea: "/fmea",
  flight: "/flights",
  assets: "/inventory",
  pdr: "/architecture",
  cdr: "/design",
  frr: "/inventory",
};
export function Reports({ p }: { p: Project }) {
  const [type, choose] = useState<Report>("parachute"),
    [busy, wait] = useState(false),
    [status, notify] = useState("");
  const [drawing, pick] = useState(
    p.pattern ? "" : (p.designs.find((d) => p.drawings?.[d.id])?.id ?? ""),
  );
  const source =
    type === "manufacturing" && drawing
      ? { ...p, pattern: p.drawings?.[drawing] }
      : p;
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  let data: ReturnType<typeof buildReport> | undefined,
    error = "";
  try {
    data = buildReport(source, type);
  } catch (e) {
    error = (e as Error).message;
  }
  function stop(msg: string) {
    worker.current?.terminate();
    worker.current = null;
    wait(false);
    notify(msg);
  }
  function generate() {
    notify("Preparing document…");
    wait(true);
    try {
      const job = new Worker(new URL("./reportWorker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = job;
      job.onerror = () =>
        stop(
          "Unable to load the PDF exporter. Reload the application and try again.",
        );
      job.onmessage = ({ data }) => {
        if (data.error) {
          stop(data.error);
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([data.bytes], { type: "application/pdf" }),
        );
        a.download =
          p.identifier.replace(/[^a-zA-Z0-9_-]/g, "_") +
          "-" +
          type +
          "-R" +
          p.revision +
          ".pdf";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        stop("Generated " + a.download);
      };
      job.postMessage({ project: source, type });
    } catch (e) {
      stop((e as Error).message);
    }
  }
  return (
    <div className="reports">
      <div className="report-list box">
        <small>Existing PDF tools</small>
        {(["parachute", "manufacturing"] as Report[]).map((k, i) => (
          <button
            type="button"
            key={k}
            disabled={busy}
            aria-pressed={type === k}
            onClick={() => {
              choose(k);
              notify("");
            }}
          >
            <span>{String(i + 1).padStart(2, "0")}</span>
            {reports[k]}
          </button>
        ))}
      </div>
      <div className="report-detail">
        <div className="report-head">
          <small>
            <i /> {p.identifier} · R{p.revision}
          </small>
          <h2>{reports[type]}</h2>
          {type === "manufacturing" && (
            <label className="drawing-choice">
              Drawing set
              <select
                disabled={busy}
                value={drawing}
                onChange={(e) => {
                  pick(e.target.value);
                  notify("");
                }}
              >
                <option value="">Project drawings</option>
                {p.designs
                  .filter((x) => p.drawings?.[x.id])
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.inputs.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <p>
            {p.name} · {p.author} · {p.updatedAt.slice(0, 10)}
          </p>
          <div className="actions">
            {busy ? (
              <button type="button" onClick={() => stop("Export cancelled.")}>
                Cancel export
              </button>
            ) : (
              <button
                type="button"
                disabled={!data || data.empty}
                className="pink"
                onClick={generate}
              >
                <Download />
                Download PDF
              </button>
            )}
            <Link to={routes[type]}>
              Open records <ArrowUpRight />
            </Link>
          </div>
          <div role="status">{status}</div>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="box">
          <small>
            <FileText />
            Document outline
          </small>
          {data?.sections.map((s, i) => (
            <details key={type + i}>
              <summary>
                {i + 1}. {s.name}
              </summary>
              {s.blocks.map((b, j) => (
                <p key={j}>
                  {b.kind === "text"
                    ? b.text
                    : b.title +
                      (b.kind === "table"
                        ? " · " + b.rows.length + " rows"
                        : " · figure")}
                </p>
              ))}
            </details>
          ))}
          {data?.warnings.map((w) => (
            <p className="caution" key={w}>
              {w}
            </p>
          ))}
          <p>
            A4 · Grayscale · Tinos, a Times New Roman fallback. Characters
            outside the bundled Latin font appear as Unicode codes.
          </p>
          {type === "manufacturing" && (
            <p>
              Includes all panels at the selected paper size, with a separate
              overview for each. Print at 100% and verify the calibration bar.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
