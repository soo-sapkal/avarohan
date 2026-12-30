import { Reports } from "./Reports";
import { Files } from "lucide-react";
import { Patterns } from "./Patterns";
import { initial as initialPattern } from "./pattern";
import { useState, useEffect, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Scissors,
  CircleHelp,
  PanelsTopLeft,
  Folders,
  Plus,
  Upload,
  Download,
  ChevronRight,
  Menu,
  X,
  Check,
  Copy,
  ChevronDown,
  Pencil,
  Trash2,
} from "lucide-react";
import { create, revise } from "./project";
import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./style.css";
import { type Project, decode, download, encode } from "./project";
import { load, persist, index } from "./storage";
import { Studio } from "./Studio";
import "./mor.css";
import "./journey.css";
const nav = [
  ["/design", "Design", PanelsTopLeft],
  ["/patterns", "Manufacture", Scissors],
  ["/reports", "Reports", Files],
  ["/projects", "My designs", Folders],
] as const;
const help = [
  "Choose Size for a target speed or Check for a known projected area or deployed dimensions. Use the full descending mass. Match the Cd source to the projected shape and any opening. Expand View formula to inspect the calculation.",
  "Select the parachute first. Practice panels are examples. Use independent flat measurements for a disk or import an SVG polygon. Print at actual size and measure the 50 mm bar before joining tiles. Projected diameter cannot be used as a cutting diameter.",
  "These existing PDF tools read saved designs and drawings. Review the outline before downloading. Export JSON in My designs to keep an editable copy.",
  "Open a project to switch to Design. New project starts a blank draft. Import JSON restores a backup. Export before switching browser profiles or clearing site data.",
];
const stepHelp = [
  "Enter the total descending mass or import a simulation CSV. After mapping a row, choose Use rocket mass only if it matches the mass carried by this canopy. A project JSON restores saved designs.",
  help[0],
  "Check the inputs beside the result. View formula shows the calculation. Choose Back to edit your values or Save and build to name the design and inspect the canopy.",
  help[1],
  "Choose a panel under Print a cutting pattern. Review the paper settings and verify the calibration bar. Generate a report uses the saved project. Export JSON keeps an editable backup.",
];
const blank = () =>
  create("Untitled project", "MOR-" + crypto.randomUUID().slice(0, 8), "TARSR");
function Manufacture({
  p,
  save,
  selected,
  remember,
  guided,
}: {
  guided?: boolean;
  p: Project;
  save: (p: Project) => boolean;
  selected?: string;
  remember: (id: string) => void;
}) {
  const [owner, select] = useState(
    selected ?? (p.pattern ? "" : (p.designs[0]?.id ?? "")),
  );
  const d = p.designs.find((x) => x.id === owner);
  const pattern = d
    ? (p.drawings?.[owner] ?? {
        ...initialPattern(),
        design: d.id + "@" + d.revision,
      })
    : p.pattern;
  return (
    <>
      {!guided && (
        <label className="drawing-choice">
          Drawing set
          <select
            value={owner}
            onChange={(e) => {
              select(e.target.value);
              remember(e.target.value);
            }}
          >
            <option value="">Project drawings</option>
            {p.designs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.inputs.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <Patterns
        guided={guided}
        key={owner}
        owner={owner}
        p={{ ...p, pattern }}
        save={(next) =>
          save(
            d
              ? { ...p, drawings: { ...p.drawings, [owner]: next.pattern! } }
              : next,
          )
        }
      />
    </>
  );
}
const initial = load();
function App() {
  const location = useLocation();
  const path =
    nav.find(([route]) => route === location.pathname)?.[0] ?? "/design";
  const title = nav.find(([route]) => route === path)![1];
  const [empty, reset] = useState(blank);
  const go = useNavigate();
  const [list, setList] = useState(initial.list),
    [active, setActive] = useState(initial.active),
    [error, warn] = useState(initial.error);
  const p = list.find((x) => x.id === active) ?? empty;
  const stored = list.some((x) => x.id === p.id);
  const nearLimit = useMemo(
    () => stored && new Blob([encode(p)]).size >= 1800000,
    [p, stored],
  );
  const [selection, remember] = useState("");
  const selected = p.designs.find((d) => d.id === selection)?.id;
  const [modal, show] = useState(""),
    [incoming, preview] = useState<Project>(),
    [menu, toggle] = useState(false),
    [search, query] = useState(""),
    [conflict, block] = useState(false);
  const [stage, stageChanged] = useState(1);
  const [draft, setDraft] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    document.title = title + " · MOR";
    toggle(false);
    query("");
  }, [title]);
  useEffect(() => {
    function closeMenu(e: KeyboardEvent) {
      if (e.key === "Escape") {
        toggle(false);
      }
    }
    window.addEventListener("keydown", closeMenu);
    function changed(e: StorageEvent) {
      if (!e.key || e.key.startsWith("avarohan:project:")) block(true);
    }
    window.addEventListener("storage", changed);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("keydown", closeMenu);
    };
  }, []);
  const unsaved = useRef(new Set<string>());
  function commit(items: Project[], id: string, write?: () => void) {
    try {
      if (conflict) throw Error();
      write?.();
      if (write) unsaved.current.delete(id);
      const existing = new Set(items.map((x) => x.id));
      for (const key of unsaved.current)
        if (!existing.has(key)) unsaved.current.delete(key);
      index(items, id);
      warn(
        unsaved.current.size
          ? "Unsaved projects: " +
              items
                .filter((x) => unsaved.current.has(x.id))
                .map((x) => x.name)
                .join(", ")
          : "",
      );
    } catch {
      if (write) unsaved.current.add(id);
      warn("Changes may be in memory only. Download JSON before reloading.");
    }
    setList(items);
    setActive(id);
    show("");
  }
  function save(item: Project, imported = false, auto = false) {
    const old = list.find((x) => x.id === item.id);
    try {
      const next = imported
        ? item
        : auto
          ? {
              ...item,
              history: item.history ?? [],
              updatedAt: new Date().toISOString(),
            }
          : revise(old, item);
      if (new Blob([encode(next)]).size > 2000000)
        throw Error(
          "Project exceeds 2 MB. Export a backup and start a new project.",
        );
      commit([next, ...list.filter((x) => x.id !== item.id)], item.id, () =>
        persist(next),
      );
      if (imported) go("/design");
      return true;
    } catch (e) {
      show(e instanceof Error ? e.message : "Could not save project.");
      return false;
    }
  }
  function start() {
    reset(blank());
    commit(list, "");
    go("/design");
  }
  function activate(id: string) {
    commit(list, id);
    go("/design");
  }
  const duplicate = list.find((x) => x.id === incoming?.id);
  const matches = (s: string) => s.toLowerCase().includes(search.toLowerCase());
  const filter = (
    <input
      type="search"
      placeholder="Search…"
      aria-label="Search"
      value={search}
      onChange={(e) => query(e.target.value)}
    />
  );
  const actions = (
    <div className="actions">
      <button type="button" onClick={() => file.current?.click()}>
        <Upload />
        Import JSON
      </button>
      <button type="button" className="pink" onClick={start}>
        <Plus />
        New project
      </button>
    </div>
  );
  return (
    <>
      <input
        hidden
        ref={file}
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            if (f.size > 2000000) throw Error("File exceeds 2 MB.");
            preview(decode(await f.text()));
            show("Import project");
          } catch (e) {
            show("Import failed — " + (e as Error).message);
          }
        }}
      />
      <a className="skip" href="#workspace">
        Skip to workspace
      </a>
      {menu && (
        <button
          type="button"
          aria-label="Close navigation"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <Link className="brand" to="/">
          <svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40">
            <path d="M1 29L17 2H24L39 29L20 38Z" fill="#fc1e89" />
            <path d="M1 29L20 15L39 29L20 38Z" />
            <path d="M12 29L20 23L28 29L20 33Z" fill="#f9e23e" />
          </svg>
          MOR
        </Link>
        <nav>
          <small>Workspace</small>
          {nav.map(([url, label, Icon]) => (
            <NavLink
              key={url}
              to={url}
              className={path === url ? "active" : ""}
              onClick={() => toggle(false)}
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <footer>
          <b>TARSR</b>
          <br />
          Team Anantam Rocketry and Space Research
          <br />
          Parachute design
        </footer>
      </aside>
      <main>
        <header>
          <button
            type="button"
            className="mobile"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => {
              toggle(true);
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLAnchorElement>("aside .brand")
                  ?.focus(),
              );
            }}
          >
            <Menu />
          </button>
          <strong className="wordmark">MOR</strong>
          <div className="crumb">
            Workspace <ChevronRight />
            {title}
          </div>
          {p && (
            <label className="select">
              <Folders />
              <select
                aria-label="Active project"
                value={p.id}
                onChange={(e) => {
                  if (!draft || confirm("Discard unsaved design changes?"))
                    commit(list, e.target.value);
                }}
              >
                {!stored && <option value={p.id}>New project</option>}
                {list.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
          )}

          <span className="status">
            {error || conflict ? (
              "Check storage"
            ) : draft ? (
              "Unsaved changes"
            ) : stored ? (
              <>
                <Check />
                Saved locally
              </>
            ) : (
              "New draft"
            )}
          </span>
          {stored && (
            <button
              type="button"
              className="export"
              aria-label="Export JSON"
              onClick={() => download(p)}
            >
              <Download />
              <span>Export JSON</span>
            </button>
          )}
          <button
            type="button"
            className="help"
            aria-label="Help"
            onClick={() => show("Help")}
          >
            <CircleHelp />
          </button>
        </header>
        <article id="workspace" tabIndex={-1}>
          {conflict && (
            <p role="alert">
              Projects changed in another tab. Download any edits and reload
              before continuing. Local writes are paused.
            </p>
          )}
          {error && (
            <div role="alert">
              {error}
              {p && !conflict && (
                <button
                  type="button"
                  onClick={() => commit(list, p.id, () => persist(p))}
                >
                  Retry local save
                </button>
              )}
              {p && (
                <button type="button" onClick={() => download(p)}>
                  Back up current project
                </button>
              )}
            </div>
          )}

          <div className="row heading" hidden={path === "/design"}>
            <h1>
              {title}
              <em>.</em>
            </h1>
            {path === "/projects" && actions}
          </div>
          {nearLimit && (
            <p role="alert">
              This project is close to the 2 MB limit. Export JSON before adding
              more designs.
            </p>
          )}
          {path === "/design" && (
            <Studio
              stageChanged={stageChanged}
              restore={() => {
                if (
                  !draft ||
                  confirm("Discard unsaved edits if you import a project?")
                )
                  file.current?.click();
              }}
              workshop={(owner) => (
                <Manufacture
                  key={owner}
                  p={p}
                  selected={owner}
                  remember={remember}
                  save={(next) => save(next, false, true)}
                  guided
                />
              )}
              reports={<Reports key={p.id} p={p} />}
              key={p.id}
              p={p}
              stored={stored}
              save={save}
              setDraft={setDraft}
              selected={selected}
              remember={remember}
            />
          )}
          {path === "/patterns" && (
            <Manufacture
              key={p.id}
              p={p}
              save={(next) => save(next, false, true)}
              selected={selected}
              remember={remember}
            />
          )}
          {path === "/reports" && <Reports key={p.id} p={p} />}
          {path === "/projects" && (
            <>
              {filter}
              {!list.length && (
                <p>
                  Save a parachute in <Link to="/design">Design</Link> or import
                  an existing JSON file.
                </p>
              )}
              {list.length > 0 &&
                !list.some((x) =>
                  matches(
                    x.name +
                      " " +
                      x.designs.map((d) => d.inputs.name).join(" "),
                  ),
                ) && <p>No matches.</p>}
              {list
                .filter((x) =>
                  matches(
                    x.name +
                      " " +
                      x.designs.map((d) => d.inputs.name).join(" "),
                  ),
                )
                .map((x) => (
                  <div key={x.id} className="item box row">
                    <div>
                      <small>
                        {x.designs.length} parachutes ·{" "}
                        {new Date(x.updatedAt).toLocaleDateString()}
                      </small>
                      <h2>{x.name}</h2>
                      {x.designs.map((d) => d.inputs.name).join(" · ")}
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className="pink"
                        onClick={() => activate(x.id)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        aria-label={"Download " + x.name}
                        onClick={() => download(x)}
                      >
                        <Download />
                      </button>
                      <button
                        type="button"
                        aria-label={"Rename " + x.name}
                        onClick={() => {
                          commit(list, x.id);
                          show("Rename project");
                        }}
                      >
                        <Pencil />
                      </button>
                      <button
                        type="button"
                        aria-label={"Delete " + x.name}
                        onClick={() => {
                          commit(list, x.id);
                          show("Delete project?");
                        }}
                      >
                        <Trash2 />
                      </button>
                      {original(x.id) && (
                        <button
                          type="button"
                          onClick={() => download(decode(original(x.id)!))}
                        >
                          Original backup
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </>
          )}
        </article>
      </main>
      <dialog ref={dialog} onCancel={() => show("")}>
        <div className="row">
          <h2>{modal}</h2>
          <button type="button" aria-label="Close" onClick={() => show("")}>
            <X />
          </button>
        </div>

        {modal === "Help" && (
          <>
            <h3>
              {path === "/design"
                ? ["Your data", "Design", "Results", "Build", "Export"][
                    stage - 1
                  ]
                : title}
            </h3>
            <p>
              {path === "/design"
                ? stepHelp[stage - 1]
                : help[nav.findIndex(([url]) => url === path)]}
            </p>
            {path === "/design" && stage === 4 && (
              <p>
                Drag to orbit or use the arrow keys. Use + and − to zoom. Select
                a panel on the canopy to change its colour. Dimensions shows
                available measurements. The 3D shape is illustrative.
              </p>
            )}
            {(path === "/patterns" || (path === "/design" && stage === 4)) && (
              <ManufactureHelp />
            )}
          </>
        )}
        {modal === "Rename project" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (name) save({ ...p, name });
            }}
          >
            <label>
              Project name
              <input
                name="name"
                defaultValue={p.name}
                required
                maxLength={80}
              />
            </label>
            <button className="pink" type="submit">
              Save name
            </button>
          </form>
        )}
        {p && modal === "Delete project?" && (
          <>
            <p>Remove {p.name} from this browser permanently?</p>
            <button
              type="button"
              onClick={() => {
                const rest = list.filter((x) => x.id !== p.id);
                try {
                  if (conflict) throw Error();
                  persist(p, true);
                  reset(blank());
                  commit(rest, rest[0]?.id || "");
                } catch {
                  show("Unable to delete. Reload and check browser storage.");
                }
              }}
            >
              Confirm deletion
            </button>
          </>
        )}
        {modal === "Import project" && incoming && (
          <>
            <h3>{incoming.name}</h3>
            {incoming.identifier} · {incoming.author}
            <p>
              {incoming.rocketConfigurations.length} rocket configurations ·{" "}
              {incoming.designs.length} designs
              {incoming.operations &&
                " · " +
                  incoming.operations.asset.length +
                  " assets · " +
                  incoming.operations.risk.length +
                  " risks · " +
                  incoming.operations.flights.length +
                  " flight datasets"}
            </p>
            {duplicate ? (
              <>
                <p>This ID already belongs to {duplicate.name}.</p>
                <div className="actions">
                  <button
                    type="button"
                    onClick={() =>
                      save(
                        {
                          ...incoming,
                          id: crypto.randomUUID(),
                          name: incoming.name.slice(0, 73) + " (copy)",
                        },
                        true,
                      )
                    }
                  >
                    <Copy />
                    Import as copy
                  </button>
                  <button
                    type="button"
                    onClick={() => show("Replace existing project?")}
                  >
                    Replace
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="pink"
                onClick={() => save(incoming, true)}
              >
                Import
              </button>
            )}
          </>
        )}
        {modal === "Replace existing project?" && duplicate && incoming && (
          <>
            <p>This overwrites {duplicate.name}.</p>
            <button type="button" onClick={() => download(duplicate)}>
              Back up original
            </button>
            <button type="button" onClick={() => save(incoming, true)}>
              Confirm replacement
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(console.error);
function ManufactureHelp() {
  const steps = [
    [
      "Cut",
      "Check grain and opening dimensions on the reviewed flat drawing. Follow the solid cut contour.",
      "M9 49L20 10H44L55 49Z",
    ],
    [
      "Stitch",
      "Match adjoining panel IDs and check the dashed stitch path and allowance against the approved plan.",
      "M12 13H52V47H12Z M17 18H47V42H17Z",
    ],
    [
      "Reinforce",
      "Check attachment marks, opening finish and reinforcement locations against the original drawing.",
      "M10 49L20 12H44L54 49Z M10 49L26 35L32 49Z",
    ],
    [
      "Assemble",
      "Check panel order, count and line routing. Save actual measurements with your build notes.",
      "M7 29Q32 -12 57 29Z M7 29L32 53L57 29 M32 29V53",
    ],
  ];
  return (
    <>
      {steps.map(([name, note, path]) => (
        <div key={name} className="work-help">
          <svg width="64" height="64" aria-hidden="true">
            <path d={path} fill="#fc1e89" fillRule="evenodd" stroke="#151213" />
            {name === "Stitch" && (
              <path d="M21 20V40" stroke="black" strokeDasharray="3 2" />
            )}
          </svg>
          <p>
            <b>{name}</b>
            <br />
            {note}
          </p>
        </div>
      ))}
    </>
  );
}
function original(id: string) {
  try {
    return localStorage.getItem("mor:original:" + id);
  } catch {
    return null;
  }
}
