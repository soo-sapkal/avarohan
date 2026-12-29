import { Reports } from "./Reports";
import { Files } from "lucide-react";
import { Records, recordPages } from "./Records";
import { Flights } from "./Flights";
import { operations, empty, type Operations } from "./operations";
import {
  GitBranch,
  Boxes,
  ClipboardList,
  Package,
  TriangleAlert,
  Activity,
} from "lucide-react";
import "./operations.css";
import { Patterns } from "./Patterns";
import { Scissors } from "lucide-react";
import "./pattern.css";
import { References } from "./References";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  Folders,
  Rocket,
  BookOpen,
  HardDrive,
  Plus,
  Upload,
  Download,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Menu,
  X,
  Check,
  Pencil,
  Trash2,
  Copy,
  Database,
  ChevronDown,
} from "lucide-react";
import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./style.css";
import { type Project, decode, download, encode } from "./project";
import { load, persist, index } from "./storage";
import { Editor, RocketForm } from "./Editors";
import { Art } from "./Art";
import { Studio } from "./Studio";
import { models, modelRecord } from "./models";
import { PanelsTopLeft as StudioIcon } from "lucide-react";
const nav = [
  ["/", "Dashboard", LayoutDashboard],
  ["/projects", "Projects", Folders],
  ["/rocket", "Rocket configuration", Rocket],
  ["/library", "Canopy library", BookOpen],
  ["/design", "Parachute design", StudioIcon],
  ["/patterns", "Pattern studio", Scissors],
  ["/architecture", "Recovery architecture", GitBranch],
  ["/materials", "Materials & hardware", Boxes],
  ["/bom", "Bill of materials", ClipboardList],
  ["/inventory", "Inventory", Package],
  ["/fmea", "FMEA", TriangleAlert],
  ["/flights", "Flight analysis", Activity],
  ["/reports", "Reports", Files],
  ["/storage", "Local storage", HardDrive],
] as const;
const initial = load();
function App() {
  const path = useLocation().pathname;
  const title = nav.find((n) => n[0] === path)?.[1] || "Dashboard";
  const go = useNavigate();
  const [list, setList] = useState(initial.list),
    [active, setActive] = useState(initial.active),
    [error, warn] = useState(initial.error);
  const p = list.find((x) => x.id === active) ?? list[0];
  const [modal, show] = useState(""),
    [incoming, preview] = useState<Project>(),
    [menu, toggle] = useState(false),
    [search, query] = useState(""),
    [sort, order] = useState(false),
    [conflict, block] = useState(false);
  const [draft, setDraft] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    document.title = title + " · AVAROHAN";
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
  function save(item: Project, imported = false) {
    const next = imported
      ? item
      : { ...item, updatedAt: new Date().toISOString() };
    if (new Blob([encode(next)]).size > 2000000) {
      show("Project exceeds 2 MB. Shorten notes before saving.");
      return;
    }
    commit([next, ...list.filter((x) => x.id !== item.id)], item.id, () =>
      persist(next),
    );
    if (
      (path === "/design" ||
        path === "/library" ||
        path === "/patterns" ||
        recordPages.includes(path) ||
        path === "/flights") &&
      !imported &&
      modal !== "New project"
    )
      return;
    if (path !== "/rocket" || modal === "New project" || imported) go("/");
    else show("Configuration saved");
  }
  function saveOperations(data: Operations) {
    if (!p) return false;
    const parsed = operations.safeParse(data);
    if (!parsed.success) throw Error(parsed.error.issues[0].message);
    const next = { ...p, operations: parsed.data };
    if (new Blob([encode(next)]).size > 2000000)
      throw Error(
        "Project exceeds 2 MB. Reduce the dataset or export it in a separate project.",
      );
    save(next);
    return true;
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
      <button
        type="button"
        className="pink"
        onClick={() => show("New project")}
      >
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
          AVAROHAN
        </Link>
        <nav>
          {nav.map(([url, label, Icon], i) => (
            <div key={url}>
              {i === 0 ? (
                <small>Workspace</small>
              ) : i === 2 ? (
                <small>Engineering</small>
              ) : i === 6 ? (
                <small>Project records</small>
              ) : i === 13 ? (
                <small>System</small>
              ) : null}
              <NavLink to={url} onClick={() => toggle(false)}>
                <Icon />
                {label}
              </NavLink>
            </div>
          ))}
        </nav>
        <footer>
          <b>TARSR</b>
          <br />
          Team Anantam Rocketry and Space Research
          <br />
          Recovery Engineering Suite<small>v0.5.0</small>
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
                {list.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
          )}
          <span
            className="status"
            title={p && new Date(p.updatedAt).toLocaleString()}
          >
            {error || conflict ? (
              "Check storage"
            ) : (
              <>
                <Check />
                {draft ? "Unsaved design" : "Saved locally"}
              </>
            )}
          </span>
          {p && (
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
          <div className="row heading">
            <h1>
              {title}
              <em>.</em>
            </h1>
            {(path === "/" || path === "/projects") && actions}
          </div>
          {!p && path !== "/library" && (
            <div className="box">
              <h2>No projects yet</h2>
              <p>Create a project or import a JSON backup to begin.</p>
              {path !== "/" && path !== "/projects" && actions}
            </div>
          )}
          {path === "/" && p && (
            <>
              <div className="hero">
                <Art />
                <div className="content">
                  <small>
                    <i />
                    Active project {p.sample && <strong>Sample</strong>}
                  </small>
                  <h2>{p.name}</h2>
                  <div className="meta">
                    {p.identifier} <span /> Rev.{" "}
                    {String(p.revision).padStart(2, "0")} <span /> {p.author}
                  </div>
                  <button
                    type="button"
                    className="black"
                    onClick={() => show("Project details")}
                  >
                    Open project <ArrowRight />
                  </button>
                </div>
              </div>
              <h2 className="quick">Quick access</h2>
              <section className="tiles">
                {(
                  [
                    [
                      "Rocket configuration",
                      "Edit dimensions, masses and flight inputs.",
                      Rocket,
                      "/rocket",
                    ],
                    [
                      "Canopy library",
                      "Browse canopy types and model availability.",
                      BookOpen,
                      "/library",
                    ],
                    [
                      "Parachute design",
                      "Create and compare recovery designs.",
                      StudioIcon,
                      "/design",
                    ],
                  ] as const
                ).map(([name, desc, Icon, url]) => (
                  <Link className="box tile" key={url} to={url}>
                    <div className="row">
                      <span>
                        <Icon />
                      </span>
                      <ArrowUpRight />
                    </div>
                    <h3>{name}</h3>
                    {desc}
                  </Link>
                ))}
              </section>
            </>
          )}
          {path === "/rocket" && p && (
            <RocketForm key={p.id + p.updatedAt} p={p} save={save} />
          )}
          {p && (recordPages.includes(path) || path === "/flights") && (
            <div className="ops" key={p.id + path}>
              {path === "/flights" ? (
                <Flights o={p.operations ?? empty()} commit={saveOperations} />
              ) : (
                <Records
                  p={p}
                  o={p.operations ?? empty()}
                  commit={saveOperations}
                  path={path}
                />
              )}
            </div>
          )}
          {path === "/reports" && p && (
            <Reports key={p.id + p.updatedAt} p={p} />
          )}
          {path === "/patterns" && p && (
            <Patterns key={p.id} p={p} save={save} />
          )}
          {path === "/design" && p && (
            <Studio key={p.id} p={p} save={save} setDraft={setDraft} />
          )}
          {path === "/library" && (
            <>
              <p>
                Flat circular and hemispherical canopies support steady descent
                estimates. Other types are available for documentation.
              </p>
              {filter}
              {p && <References key={p.id} p={p} save={save} search={search} />}
              <section>
                {models
                  .map(modelRecord)
                  .filter((t) => matches(t.name))
                  .map((t) => (
                    <div key={t.id} className="box">
                      <BookOpen />
                      <h3>{t.name}</h3>
                      <p>{t.description}</p>
                      <p>{t.modelVersion ?? "Catalogue only"}</p>
                      <p>{t.limitation}</p>
                      {p && (
                        <Link to={"/design?model=" + t.id}>Start design →</Link>
                      )}
                    </div>
                  ))}
              </section>
              {!models.some((id) => matches(modelRecord(id).name)) && (
                <p>No canopy types match.</p>
              )}
            </>
          )}
          {path === "/projects" && !!list.length && (
            <>
              <div className="row">
                {filter}
                <button type="button" onClick={() => order(!sort)}>
                  {sort ? "Name A–Z" : "Last updated"}
                  <ChevronDown />
                </button>
              </div>
              {[...list]
                .sort((a, b) =>
                  sort
                    ? a.name.localeCompare(b.name)
                    : b.updatedAt.localeCompare(a.updatedAt),
                )
                .filter((x) =>
                  matches(x.name + " " + x.author + " " + x.identifier),
                )
                .map((x) => (
                  <div className="box row item" key={x.id}>
                    <div>
                      <h3>
                        {x.name} {x.sample && <strong>Sample</strong>}
                      </h3>
                      {x.identifier} · Rev. {x.revision} · {x.author} ·{" "}
                      {new Date(x.updatedAt).toLocaleString()}
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        aria-label={"Download " + x.name}
                        onClick={() => download(x)}
                      >
                        <Download />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          commit(list, x.id);
                          show("Project details");
                        }}
                      >
                        Open <ArrowUpRight />
                      </button>
                    </div>
                  </div>
                ))}
              {!list.some((x) =>
                matches(x.name + " " + x.author + " " + x.identifier),
              ) && <p>No matching projects.</p>}
            </>
          )}
          {path === "/storage" && (
            <div className="box">
              <Database />
              <h2>
                {list.length} projects ·{" "}
                {(new Blob(list.map(encode)).size / 1024).toFixed(1)} KiB
              </h2>
              <p>
                Estimated JSON size. Projects stay in this browser on this site.
                Clearing site data removes saved work. Export each project
                before changing devices.
              </p>
              <Link to="/projects">Manage projects →</Link>
            </div>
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
        {(modal === "New project" || modal === "Edit project") && (
          <Editor p={modal === "Edit project" ? p : undefined} save={save} />
        )}
        {p && modal === "Project details" && (
          <>
            <h3>{p.name}</h3>
            {p.identifier} · Rev. {p.revision} · {p.author}
            <p>{p.notes}</p>
            <p>Last updated {new Date(p.updatedAt).toLocaleString()}</p>
            <div className="actions">
              <button
                type="button"
                className="pink"
                onClick={() => {
                  show("");
                  go("/rocket");
                }}
              >
                <Rocket />
                Rocket configuration
              </button>
              <button type="button" onClick={() => show("Edit project")}>
                <Pencil />
                Edit project
              </button>
              <button type="button" onClick={() => download(p)}>
                <Download />
                Export JSON
              </button>
              <button type="button" onClick={() => show("Delete project?")}>
                <Trash2 />
                Delete
              </button>
            </div>
          </>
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
            {incoming.identifier} · Rev. {incoming.revision} · {incoming.author}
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
