import { create, decode, encode, type Project } from "./project";
const prefix = "avarohan:project:";
export function index(list: Project[], active: string) {
  localStorage.setItem(
    "avarohan:index",
    JSON.stringify({ schemaVersion: 1, ids: list.map((p) => p.id) }),
  );
  localStorage.setItem(
    "avarohan:settings",
    JSON.stringify({ schemaVersion: 1, active }),
  );
}
export function persist(p: Project, remove = false) {
  if (remove) localStorage.removeItem(prefix + p.id);
  else localStorage.setItem(prefix + p.id, encode(p));
}
export function load() {
  const list: Project[] = [];
  let active = "",
    error = "";
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(prefix));
    for (const key of keys) {
      try {
        const p = decode(localStorage.getItem(key)!);
        if (prefix + p.id !== key) throw Error();
        list.push(p);
      } catch {
        error = "Some local records could not be read. They remain in storage.";
      }
    }
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (!keys.length && !localStorage.getItem("avarohan:index")) {
      const p = create("Kestrel I", "TAR-001", "TARSR", true);
      list.push(p);
      persist(p);
    }
    active = JSON.parse(
      localStorage.getItem("avarohan:settings") || "{}",
    )?.active;
    if (!list.some((p) => p.id === active)) active = list[0]?.id || "";
    index(list, active);
  } catch {
    error =
      "Browser storage unavailable or full. Download JSON to keep changes.";
  }
  return { list, active, error };
}
