import { decode, encode, type Project } from "./project";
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
  if (remove) {
    localStorage.removeItem(prefix + p.id);
    localStorage.removeItem("mor:original:" + p.id);
  } else {
    const key = prefix + p.id;
    const raw = localStorage.getItem(key);
    if (
      raw &&
      JSON.parse(raw).schemaVersion < 3 &&
      (p.history || p.drawings) &&
      !localStorage.getItem("mor:original:" + p.id)
    )
      localStorage.setItem("mor:original:" + p.id, raw);
    localStorage.setItem(key, encode(p));
  }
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
